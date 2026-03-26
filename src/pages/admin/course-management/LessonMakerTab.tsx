import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Search, Plus, Pencil, Trash2, Video, FileText, Eye, BookOpen, ClipboardList, X } from 'lucide-react';

const LessonMakerTab = () => {
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [editDialog, setEditDialog] = useState<{ open: boolean; lesson?: any }>({ open: false });
  const [materialPicker, setMaterialPicker] = useState<{ open: boolean; lessonId: string; type: 'quiz' | 'assignment' }>({ open: false, lessonId: '', type: 'quiz' });
  const [materialSearch, setMaterialSearch] = useState('');
  const [form, setForm] = useState({ title: '', video_url: '', video_platform: 'youtube', lesson_type: 'video', duration_minutes: '0', is_preview: false, section_id: '', description: '' });
  const qc = useQueryClient();

  const { data: courses = [] } = useQuery({
    queryKey: ['admin-all-courses-for-lessons'],
    queryFn: async () => {
      const { data } = await supabase.from('courses').select('id, title').order('title');
      return data ?? [];
    },
  });

  const { data: sections = [] } = useQuery({
    queryKey: ['admin-all-sections', courseFilter],
    queryFn: async () => {
      let q = supabase.from('course_sections').select('*, courses!course_sections_course_id_fkey(title)').order('sort_order');
      if (courseFilter !== 'all') q = q.eq('course_id', courseFilter);
      const { data } = await q;
      return data ?? [];
    },
  });

  const { data: lessons = [], isLoading } = useQuery({
    queryKey: ['admin-all-lessons', courseFilter, search],
    queryFn: async () => {
      const sectionIds = sections.map((s: any) => s.id);
      if (courseFilter !== 'all' && sectionIds.length === 0) return [];
      let q = supabase.from('lessons').select('*, course_sections!lessons_section_id_fkey(title, course_id, courses!course_sections_course_id_fkey(title))').order('sort_order');
      if (courseFilter !== 'all') q = q.in('section_id', sectionIds);
      if (search) q = q.ilike('title', `%${search}%`);
      const { data } = await q;
      return data ?? [];
    },
    enabled: courseFilter === 'all' || sections.length > 0,
  });

  // Fetch linked materials for all lessons
  const lessonIds = lessons.map((l: any) => l.id);
  const { data: lessonMaterials = [] } = useQuery({
    queryKey: ['lesson-materials', lessonIds],
    enabled: lessonIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase.from('lesson_materials').select('*').in('lesson_id', lessonIds);
      return data ?? [];
    },
  });

  // Fetch all quizzes and assignments for the picker
  const { data: allQuizzes = [] } = useQuery({
    queryKey: ['all-quizzes-picker'],
    queryFn: async () => {
      const { data } = await supabase.from('quizzes').select('id, title, status, course_id, courses!quizzes_course_id_fkey(title)').order('title');
      return data ?? [];
    },
  });

  const { data: allAssignments = [] } = useQuery({
    queryKey: ['all-assignments-picker'],
    queryFn: async () => {
      const { data } = await supabase.from('assignments').select('id, title, is_published, course_id, courses!assignments_course_id_fkey(title)').order('title');
      return data ?? [];
    },
  });

  const saveLesson = useMutation({
    mutationFn: async (payload: any) => {
      if (payload.id) {
        const { id, ...rest } = payload;
        const { error } = await supabase.from('lessons').update(rest).eq('id', id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('lessons').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-all-lessons'] });
      setEditDialog({ open: false });
      toast.success('Lesson saved');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteLesson = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('lessons').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-all-lessons'] }); toast.success('Lesson deleted'); },
  });

  const linkMaterial = useMutation({
    mutationFn: async ({ lessonId, type, materialId }: { lessonId: string; type: string; materialId: string }) => {
      const { error } = await supabase.from('lesson_materials').insert({ lesson_id: lessonId, material_type: type, material_id: materialId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lesson-materials'] });
      setMaterialPicker({ open: false, lessonId: '', type: 'quiz' });
      toast.success('Material linked');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const unlinkMaterial = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('lesson_materials').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['lesson-materials'] }); toast.success('Material removed'); },
  });

  const openEdit = (lesson?: any) => {
    if (lesson) {
      setForm({ title: lesson.title, video_url: lesson.video_url || '', video_platform: lesson.video_platform || 'youtube', lesson_type: lesson.lesson_type || 'video', duration_minutes: String(lesson.duration_minutes || 0), is_preview: lesson.is_preview ?? false, section_id: lesson.section_id, description: lesson.description || '' });
    } else {
      setForm({ title: '', video_url: '', video_platform: 'youtube', lesson_type: 'video', duration_minutes: '0', is_preview: false, section_id: sections[0]?.id || '', description: '' });
    }
    setEditDialog({ open: true, lesson });
  };

  const handleSave = () => {
    if (!form.title.trim() || !form.section_id) return toast.error('Title and section required');
    const payload: any = { ...form, duration_minutes: parseInt(form.duration_minutes) || 0 };
    if (editDialog.lesson) payload.id = editDialog.lesson.id;
    saveLesson.mutate(payload);
  };

  const getMaterialsForLesson = (lessonId: string) => lessonMaterials.filter((m: any) => m.lesson_id === lessonId);

  const getQuizTitle = (id: string) => allQuizzes.find((q: any) => q.id === id)?.title || 'Quiz';
  const getAssignmentTitle = (id: string) => allAssignments.find((a: any) => a.id === id)?.title || 'Assignment';

  const filteredPickerItems = materialPicker.type === 'quiz'
    ? allQuizzes.filter((q: any) => !materialSearch || q.title.toLowerCase().includes(materialSearch.toLowerCase()))
    : allAssignments.filter((a: any) => !materialSearch || a.title.toLowerCase().includes(materialSearch.toLowerCase()));

  const alreadyLinked = new Set(
    lessonMaterials
      .filter((m: any) => m.lesson_id === materialPicker.lessonId && m.material_type === materialPicker.type)
      .map((m: any) => m.material_id)
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search lessons..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
        </div>
        <Select value={courseFilter} onValueChange={setCourseFilter}>
          <SelectTrigger className="w-48 h-9"><SelectValue placeholder="All Courses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Courses</SelectItem>
            {courses.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button size="sm" className="gap-1 bg-accent hover:bg-accent-hover text-accent-foreground" onClick={() => openEdit()}>
          <Plus className="h-4 w-4" /> New Lesson
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lesson</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Materials</TableHead>
                <TableHead>Preview</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : lessons.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No lessons found.</TableCell></TableRow>
              ) : lessons.map((l: any) => {
                const mats = getMaterialsForLesson(l.id);
                return (
                  <TableRow key={l.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {l.lesson_type === 'video' ? <Video className="h-4 w-4 text-primary shrink-0" /> : <FileText className="h-4 w-4 text-muted-foreground shrink-0" />}
                        <span className="text-sm font-medium truncate max-w-[200px]">{l.title}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground truncate max-w-[150px]">{l.course_sections?.courses?.title || '—'}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{l.lesson_type}</Badge></TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1 items-center">
                        {mats.map((m: any) => (
                          <Badge key={m.id} variant="secondary" className="text-[10px] gap-1 pr-1">
                            {m.material_type === 'quiz' ? <BookOpen className="h-3 w-3" /> : <ClipboardList className="h-3 w-3" />}
                            {m.material_type === 'quiz' ? getQuizTitle(m.material_id) : getAssignmentTitle(m.material_id)}
                            <button onClick={() => unlinkMaterial.mutate(m.id)} className="ml-0.5 hover:text-destructive"><X className="h-3 w-3" /></button>
                          </Badge>
                        ))}
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setMaterialSearch(''); setMaterialPicker({ open: true, lessonId: l.id, type: 'quiz' }); }} title="Add Quiz">
                          <BookOpen className="h-3 w-3 text-primary" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setMaterialSearch(''); setMaterialPicker({ open: true, lessonId: l.id, type: 'assignment' }); }} title="Add Assignment">
                          <ClipboardList className="h-3 w-3 text-primary" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>{l.is_preview ? <Eye className="h-4 w-4 text-primary" /> : <span className="text-xs text-muted-foreground">No</span>}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(l)}><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteLesson.mutate(l.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit Lesson Dialog */}
      <Dialog open={editDialog.open} onOpenChange={o => setEditDialog({ ...editDialog, open: o })}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editDialog.lesson ? 'Edit Lesson' : 'New Lesson'}</DialogTitle>
            <DialogDescription>Fill in the lesson details below.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Section</Label>
              <Select value={form.section_id} onValueChange={v => setForm(f => ({ ...f, section_id: v }))}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Select section" /></SelectTrigger>
                <SelectContent>
                  {sections.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.courses?.title ? `${s.courses.title} → ` : ''}{s.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Title</Label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="h-9" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Type</Label>
                <Select value={form.lesson_type} onValueChange={v => setForm(f => ({ ...f, lesson_type: v }))}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="video">Video</SelectItem>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="pdf">PDF</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Duration (min)</Label>
                <Input type="number" value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: e.target.value }))} className="h-9" />
              </div>
            </div>
            <div>
              <Label className="text-xs">Video URL</Label>
              <Input value={form.video_url} onChange={e => setForm(f => ({ ...f, video_url: e.target.value }))} className="h-9" placeholder="https://youtube.com/..." />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.is_preview} onCheckedChange={v => setForm(f => ({ ...f, is_preview: v }))} />
              <Label className="text-xs">Free Preview</Label>
            </div>
            <Button onClick={handleSave} className="w-full bg-accent hover:bg-accent-hover text-accent-foreground" disabled={saveLesson.isPending}>
              {saveLesson.isPending ? 'Saving...' : 'Save Lesson'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Material Picker Dialog */}
      <Dialog open={materialPicker.open} onOpenChange={o => setMaterialPicker({ ...materialPicker, open: o })}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Attach {materialPicker.type === 'quiz' ? 'Quiz' : 'Assignment'}</DialogTitle>
            <DialogDescription>Search and select a {materialPicker.type} to link to this lesson.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Button variant={materialPicker.type === 'quiz' ? 'default' : 'outline'} size="sm" onClick={() => setMaterialPicker(p => ({ ...p, type: 'quiz' }))}>Quizzes</Button>
              <Button variant={materialPicker.type === 'assignment' ? 'default' : 'outline'} size="sm" onClick={() => setMaterialPicker(p => ({ ...p, type: 'assignment' }))}>Assignments</Button>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder={`Search ${materialPicker.type}s...`} value={materialSearch} onChange={e => setMaterialSearch(e.target.value)} className="pl-9 h-9" />
            </div>
            <div className="max-h-[300px] overflow-y-auto space-y-1">
              {filteredPickerItems.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No {materialPicker.type}s found.</p>
              ) : filteredPickerItems.map((item: any) => {
                const linked = alreadyLinked.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between p-2 rounded-md border text-sm ${linked ? 'opacity-50 bg-muted' : 'hover:bg-muted cursor-pointer'}`}
                    onClick={() => !linked && linkMaterial.mutate({ lessonId: materialPicker.lessonId, type: materialPicker.type, materialId: item.id })}
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.courses?.title || 'Independent'}</p>
                    </div>
                    {linked ? (
                      <Badge variant="secondary" className="text-[10px] shrink-0">Linked</Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] shrink-0">{materialPicker.type === 'quiz' ? (item.status || 'draft') : (item.is_published ? 'Published' : 'Draft')}</Badge>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LessonMakerTab;
