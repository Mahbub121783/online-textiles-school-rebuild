import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Search, Plus, Pencil, Trash2, Eye, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';

const QuizManagementTab = () => {
  const [subTab, setSubTab] = useState('quizzes');
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [editDialog, setEditDialog] = useState<{ open: boolean; quiz?: any }>({ open: false });
  const [form, setForm] = useState({ title: '', course_id: '', description: '', pass_percentage: '60', max_attempts: '3', time_limit_minutes: '', is_published: false });
  const qc = useQueryClient();

  const { data: courses = [] } = useQuery({
    queryKey: ['quiz-mgmt-courses'],
    queryFn: async () => {
      const { data } = await supabase.from('courses').select('id, title').order('title');
      return data ?? [];
    },
  });

  const { data: quizzes = [], isLoading } = useQuery({
    queryKey: ['admin-quizzes', courseFilter, search],
    queryFn: async () => {
      let q = supabase.from('quizzes').select('*, courses!quizzes_course_id_fkey(title)').order('created_at', { ascending: false });
      if (courseFilter !== 'all') q = q.eq('course_id', courseFilter);
      if (search) q = q.ilike('title', `%${search}%`);
      const { data } = await q;
      return data ?? [];
    },
  });

  const { data: attempts = [] } = useQuery({
    queryKey: ['admin-quiz-attempts', courseFilter, search],
    enabled: subTab === 'attempts',
    queryFn: async () => {
      let q = supabase.from('quiz_attempts').select('*, quizzes!quiz_attempts_quiz_id_fkey(title, course_id, courses!quizzes_course_id_fkey(title)), user_profiles!quiz_attempts_user_id_fkey(full_name)').order('started_at', { ascending: false }).limit(100);
      const { data } = await q;
      let results = data ?? [];
      if (courseFilter !== 'all') results = results.filter((a: any) => a.quizzes?.course_id === courseFilter);
      if (search) results = results.filter((a: any) => a.user_profiles?.full_name?.toLowerCase().includes(search.toLowerCase()) || a.quizzes?.title?.toLowerCase().includes(search.toLowerCase()));
      return results;
    },
  });

  const saveQuiz = useMutation({
    mutationFn: async (payload: any) => {
      if (payload.id) {
        const { id, ...rest } = payload;
        const { error } = await supabase.from('quizzes').update(rest).eq('id', id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('quizzes').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-quizzes'] }); setEditDialog({ open: false }); toast.success('Quiz saved'); },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteQuiz = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('quizzes').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-quizzes'] }); toast.success('Quiz deleted'); },
  });

  const openEdit = (quiz?: any) => {
    if (quiz) {
      setForm({ title: quiz.title, course_id: quiz.course_id, description: quiz.description || '', pass_percentage: String(quiz.pass_percentage || 60), max_attempts: String(quiz.max_attempts || 3), time_limit_minutes: String(quiz.time_limit_minutes || ''), is_published: quiz.is_published ?? false });
    } else {
      setForm({ title: '', course_id: courses[0]?.id || '', description: '', pass_percentage: '60', max_attempts: '3', time_limit_minutes: '', is_published: false });
    }
    setEditDialog({ open: true, quiz });
  };

  const handleSave = () => {
    if (!form.title.trim() || !form.course_id) return toast.error('Title and course required');
    const payload: any = { title: form.title, course_id: form.course_id, description: form.description, pass_percentage: parseInt(form.pass_percentage) || 60, max_attempts: parseInt(form.max_attempts) || 3, time_limit_minutes: form.time_limit_minutes ? parseInt(form.time_limit_minutes) : null, is_published: form.is_published };
    if (editDialog.quiz) payload.id = editDialog.quiz.id;
    saveQuiz.mutate(payload);
  };

  return (
    <div className="space-y-4">
      <Tabs value={subTab} onValueChange={setSubTab}>
        <TabsList>
          <TabsTrigger value="quizzes">Quiz Manager</TabsTrigger>
          <TabsTrigger value="attempts">Quiz Results</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
        </div>
        <Select value={courseFilter} onValueChange={setCourseFilter}>
          <SelectTrigger className="w-48 h-9"><SelectValue placeholder="All Courses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Courses</SelectItem>
            {courses.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}
          </SelectContent>
        </Select>
        {subTab === 'quizzes' && (
          <Button size="sm" className="gap-1 bg-accent hover:bg-accent-hover text-accent-foreground" onClick={() => openEdit()}>
            <Plus className="h-4 w-4" /> New Quiz
          </Button>
        )}
      </div>

      {subTab === 'quizzes' ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quiz</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Pass %</TableHead>
                  <TableHead>Attempts</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                ) : quizzes.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No quizzes found.</TableCell></TableRow>
                ) : quizzes.map((q: any) => (
                  <TableRow key={q.id}>
                    <TableCell className="font-medium text-sm">{q.title}</TableCell>
                    <TableCell className="text-sm text-muted-foreground truncate max-w-[150px]">{q.courses?.title || '—'}</TableCell>
                    <TableCell className="text-sm">{q.pass_percentage}%</TableCell>
                    <TableCell className="text-sm">{q.max_attempts}</TableCell>
                    <TableCell>
                      <Badge variant={q.is_published ? 'default' : 'outline'} className="text-xs">
                        {q.is_published ? 'Published' : 'Draft'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(q)}><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteQuiz.mutate(q.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Quiz</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attempts.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No attempts yet.</TableCell></TableRow>
                ) : attempts.map((a: any) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium text-sm">{a.user_profiles?.full_name || 'Unknown'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{a.quizzes?.title || '—'}</TableCell>
                    <TableCell className="text-sm">{a.score}/{a.total_points} ({a.percentage}%)</TableCell>
                    <TableCell>
                      {a.passed ? (
                        <Badge variant="default" className="gap-1 text-xs"><CheckCircle2 className="h-3 w-3" /> Passed</Badge>
                      ) : (
                        <Badge variant="destructive" className="gap-1 text-xs"><XCircle className="h-3 w-3" /> Failed</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{a.completed_at ? format(new Date(a.completed_at), 'MMM d, HH:mm') : 'In progress'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={editDialog.open} onOpenChange={o => setEditDialog({ ...editDialog, open: o })}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editDialog.quiz ? 'Edit Quiz' : 'New Quiz'}</DialogTitle>
            <DialogDescription>Configure quiz settings.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Course</Label>
              <Select value={form.course_id} onValueChange={v => setForm(f => ({ ...f, course_id: v }))}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>{courses.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Title</Label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="h-9" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Pass %</Label>
                <Input type="number" value={form.pass_percentage} onChange={e => setForm(f => ({ ...f, pass_percentage: e.target.value }))} className="h-9" />
              </div>
              <div>
                <Label className="text-xs">Max Attempts</Label>
                <Input type="number" value={form.max_attempts} onChange={e => setForm(f => ({ ...f, max_attempts: e.target.value }))} className="h-9" />
              </div>
              <div>
                <Label className="text-xs">Time (min)</Label>
                <Input type="number" value={form.time_limit_minutes} onChange={e => setForm(f => ({ ...f, time_limit_minutes: e.target.value }))} className="h-9" placeholder="∞" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.is_published} onCheckedChange={v => setForm(f => ({ ...f, is_published: v }))} />
              <Label className="text-xs">Published</Label>
            </div>
            <Button onClick={handleSave} className="w-full bg-accent hover:bg-accent-hover text-accent-foreground" disabled={saveQuiz.isPending}>
              {saveQuiz.isPending ? 'Saving...' : 'Save Quiz'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default QuizManagementTab;
