import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { toast } from '@/hooks/use-toast';
import { Save, Plus, Trash2, ChevronDown, GripVertical, Video, FileText } from 'lucide-react';

const CourseBuilder = () => {
  const { courseId } = useParams();
  const isNew = !courseId || courseId === 'new';
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [form, setForm] = useState({
    title: '', slug: '', short_description: '', description: '', difficulty_level: 'beginner',
    language: 'en', price: '0', discount_price: '', category_id: '', thumbnail_url: '',
    intro_video_url: '', meta_title: '', meta_description: '',
  });
  const [saving, setSaving] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await supabase.from('categories').select('*').order('sort_order');
      return data ?? [];
    },
  });

  const { data: course } = useQuery({
    queryKey: ['instructor-course', courseId],
    enabled: !isNew,
    queryFn: async () => {
      const { data } = await supabase.from('courses').select('*').eq('id', courseId!).single();
      return data;
    },
  });

  const { data: sections = [], refetch: refetchSections } = useQuery({
    queryKey: ['course-sections-edit', courseId],
    enabled: !isNew,
    queryFn: async () => {
      const { data } = await supabase
        .from('course_sections')
        .select('*, lessons(*)')
        .eq('course_id', courseId!)
        .order('sort_order');
      return (data ?? []).map((s: any) => ({
        ...s,
        lessons: (s.lessons ?? []).sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
      }));
    },
  });

  useEffect(() => {
    if (course) {
      setForm({
        title: course.title || '', slug: course.slug || '',
        short_description: course.short_description || '', description: course.description || '',
        difficulty_level: course.difficulty_level || 'beginner', language: course.language || 'en',
        price: String(course.price ?? 0), discount_price: course.discount_price ? String(course.discount_price) : '',
        category_id: course.category_id ? String(course.category_id) : '',
        thumbnail_url: course.thumbnail_url || '', intro_video_url: course.intro_video_url || '',
        meta_title: course.meta_title || '', meta_description: course.meta_description || '',
      });
    }
  }, [course]);

  const generateSlug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const update = (field: string, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'title' && (isNew || !prev.slug)) next.slug = generateSlug(value);
      return next;
    });
  };

  const handleSave = async () => {
    if (!form.title.trim()) { toast({ title: 'Error', description: 'Title is required', variant: 'destructive' }); return; }
    setSaving(true);
    const payload = {
      title: form.title, slug: form.slug || generateSlug(form.title),
      short_description: form.short_description || null, description: form.description || null,
      difficulty_level: form.difficulty_level, language: form.language,
      price: Number(form.price) || 0, discount_price: form.discount_price ? Number(form.discount_price) : null,
      category_id: form.category_id ? Number(form.category_id) : null,
      thumbnail_url: form.thumbnail_url || null, intro_video_url: form.intro_video_url || null,
      meta_title: form.meta_title || null, meta_description: form.meta_description || null,
      instructor_id: user!.id,
    };

    if (isNew) {
      const { data, error } = await supabase.from('courses').insert(payload).select().single();
      if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); }
      else { toast({ title: 'Course created!' }); navigate(`/instructor/courses/${data.id}`, { replace: true }); }
    } else {
      const { error } = await supabase.from('courses').update(payload).eq('id', courseId!);
      if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); }
      else { toast({ title: 'Course saved!' }); qc.invalidateQueries({ queryKey: ['instructor-course', courseId] }); }
    }
    setSaving(false);
  };

  const submitForReview = async () => {
    const { error } = await supabase.from('courses').update({ review_status: 'pending' }).eq('id', courseId!);
    if (!error) { toast({ title: 'Submitted for review!' }); qc.invalidateQueries({ queryKey: ['instructor-course', courseId] }); }
  };

  // Section management
  const addSection = async () => {
    const { error } = await supabase.from('course_sections').insert({
      course_id: courseId!,
      title: `Section ${sections.length + 1}`,
      sort_order: sections.length,
    });
    if (!error) refetchSections();
  };

  const updateSection = async (sectionId: string, title: string) => {
    await supabase.from('course_sections').update({ title }).eq('id', sectionId);
    refetchSections();
  };

  const deleteSection = async (sectionId: string) => {
    await supabase.from('course_sections').delete().eq('id', sectionId);
    refetchSections();
  };

  // Lesson management
  const addLesson = async (sectionId: string, lessonCount: number) => {
    const { error } = await supabase.from('lessons').insert({
      section_id: sectionId,
      title: `Lesson ${lessonCount + 1}`,
      sort_order: lessonCount,
    });
    if (!error) refetchSections();
  };

  const updateLesson = async (lessonId: string, updates: any) => {
    await supabase.from('lessons').update(updates).eq('id', lessonId);
    refetchSections();
  };

  const deleteLesson = async (lessonId: string) => {
    await supabase.from('lessons').delete().eq('id', lessonId);
    refetchSections();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-2xl font-bold">{isNew ? 'Create Course' : 'Edit Course'}</h2>
        <div className="flex gap-2">
          {!isNew && course?.review_status === 'draft' && (
            <Button variant="outline" onClick={submitForReview}>Submit for Review</Button>
          )}
          <Button onClick={handleSave} disabled={saving} className="bg-accent hover:bg-accent-hover text-accent-foreground gap-2">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          {!isNew && <TabsTrigger value="curriculum">Curriculum</TabsTrigger>}
          <TabsTrigger value="seo">SEO</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="space-y-4 mt-4">
          <div className="bg-card border rounded-xl p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 sm:col-span-2">
                <Label>Course Title *</Label>
                <Input value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="e.g. Introduction to Textile Spinning" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Slug</Label>
                <Input value={form.slug} onChange={(e) => update('slug', e.target.value)} placeholder="auto-generated-from-title" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Short Description</Label>
                <Textarea value={form.short_description} onChange={(e) => update('short_description', e.target.value)} rows={2} placeholder="Brief summary (shown in cards)" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Full Description</Label>
                <Textarea value={form.description} onChange={(e) => update('description', e.target.value)} rows={6} placeholder="Detailed course description..." />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={form.category_id} onValueChange={(v) => update('category_id', v)}>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>{categories.map((c: any) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Difficulty</Label>
                <Select value={form.difficulty_level} onValueChange={(v) => update('difficulty_level', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Price (৳)</Label>
                <Input type="number" value={form.price} onChange={(e) => update('price', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Discount Price (৳)</Label>
                <Input type="number" value={form.discount_price} onChange={(e) => update('discount_price', e.target.value)} placeholder="Optional" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Thumbnail URL</Label>
                <Input value={form.thumbnail_url} onChange={(e) => update('thumbnail_url', e.target.value)} placeholder="https://..." />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Intro Video URL</Label>
                <Input value={form.intro_video_url} onChange={(e) => update('intro_video_url', e.target.value)} placeholder="YouTube or Vimeo URL" />
              </div>
            </div>
          </div>
        </TabsContent>

        {!isNew && (
          <TabsContent value="curriculum" className="space-y-4 mt-4">
            <div className="bg-card border rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading font-bold">Sections & Lessons</h3>
                <Button size="sm" variant="outline" className="gap-1" onClick={addSection}>
                  <Plus className="h-4 w-4" /> Add Section
                </Button>
              </div>

              {sections.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">No sections yet. Add your first section to start building curriculum.</p>
              ) : (
                <div className="space-y-3">
                  {sections.map((section: any, sIdx: number) => (
                    <Collapsible key={section.id} defaultOpen>
                      <div className="border rounded-lg">
                        <CollapsibleTrigger className="flex items-center gap-2 w-full p-3 hover:bg-muted/50 rounded-t-lg">
                          <GripVertical className="h-4 w-4 text-muted-foreground" />
                          <Input
                            value={section.title}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => updateSection(section.id, e.target.value)}
                            onBlur={(e) => updateSection(section.id, e.target.value)}
                            className="flex-1 h-8 text-sm font-medium border-0 bg-transparent p-0 focus-visible:ring-0"
                          />
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); deleteSection(section.id); }}>
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <div className="p-3 pt-0 space-y-2">
                            {section.lessons.map((lesson: any) => (
                              <div key={lesson.id} className="flex items-start gap-2 p-3 rounded-lg bg-muted/30 border">
                                <div className="flex-1 space-y-2">
                                  <Input
                                    value={lesson.title}
                                    onChange={(e) => updateLesson(lesson.id, { title: e.target.value })}
                                    className="h-8 text-sm"
                                    placeholder="Lesson title"
                                  />
                                  <div className="grid grid-cols-2 gap-2">
                                    <Input
                                      value={lesson.video_url || ''}
                                      onChange={(e) => updateLesson(lesson.id, { video_url: e.target.value })}
                                      className="h-8 text-xs"
                                      placeholder="Video URL"
                                    />
                                    <Input
                                      type="number"
                                      value={lesson.duration_minutes || ''}
                                      onChange={(e) => updateLesson(lesson.id, { duration_minutes: Number(e.target.value) || 0 })}
                                      className="h-8 text-xs"
                                      placeholder="Duration (min)"
                                    />
                                  </div>
                                  <Textarea
                                    value={lesson.description || ''}
                                    onChange={(e) => updateLesson(lesson.id, { description: e.target.value })}
                                    className="text-xs min-h-[60px]"
                                    placeholder="Lesson description"
                                  />
                                  <div className="flex items-center gap-4">
                                    <div className="flex items-center gap-2">
                                      <Switch
                                        checked={lesson.is_preview || false}
                                        onCheckedChange={(v) => updateLesson(lesson.id, { is_preview: v })}
                                      />
                                      <Label className="text-xs">Free Preview</Label>
                                    </div>
                                    <Select
                                      value={lesson.lesson_type || 'video'}
                                      onValueChange={(v) => updateLesson(lesson.id, { lesson_type: v })}
                                    >
                                      <SelectTrigger className="h-7 w-28 text-xs"><SelectValue /></SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="video"><Video className="h-3 w-3 inline mr-1" />Video</SelectItem>
                                        <SelectItem value="text"><FileText className="h-3 w-3 inline mr-1" />Text</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                </div>
                                <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => deleteLesson(lesson.id)}>
                                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                                </Button>
                              </div>
                            ))}
                            <Button size="sm" variant="ghost" className="gap-1 text-xs" onClick={() => addLesson(section.id, section.lessons.length)}>
                              <Plus className="h-3.5 w-3.5" /> Add Lesson
                            </Button>
                          </div>
                        </CollapsibleContent>
                      </div>
                    </Collapsible>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        )}

        <TabsContent value="seo" className="space-y-4 mt-4">
          <div className="bg-card border rounded-xl p-6 space-y-4">
            <div className="space-y-2">
              <Label>Meta Title</Label>
              <Input value={form.meta_title} onChange={(e) => update('meta_title', e.target.value)} placeholder="SEO title (max 60 chars)" maxLength={60} />
            </div>
            <div className="space-y-2">
              <Label>Meta Description</Label>
              <Textarea value={form.meta_description} onChange={(e) => update('meta_description', e.target.value)} placeholder="SEO description (max 160 chars)" maxLength={160} rows={3} />
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CourseBuilder;
