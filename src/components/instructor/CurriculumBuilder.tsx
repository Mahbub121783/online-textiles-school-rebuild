import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Plus, Trash2, ChevronDown, GripVertical, Video, FileText, FileQuestion, ClipboardList, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import LessonModal from './LessonModal';
import QuizBuilderModal from './QuizBuilderModal';
import AssignmentModal from './AssignmentModal';

interface CurriculumBuilderProps {
  courseId: string;
}

const CurriculumBuilder = ({ courseId }: CurriculumBuilderProps) => {
  const qc = useQueryClient();
  const [lessonModal, setLessonModal] = useState<{ open: boolean; sectionId: string; lesson?: any }>({ open: false, sectionId: '' });
  const [quizModal, setQuizModal] = useState<{ open: boolean; sectionId: string; quiz?: any; questions?: any[] }>({ open: false, sectionId: '' });
  const [assignmentModal, setAssignmentModal] = useState<{ open: boolean; sectionId: string; assignment?: any }>({ open: false, sectionId: '' });

  const { data: sections = [], refetch } = useQuery({
    queryKey: ['curriculum-sections', courseId],
    queryFn: async () => {
      const { data } = await supabase
        .from('course_sections')
        .select('*, lessons(*)')
        .eq('course_id', courseId)
        .order('sort_order');

      const sectionIds = (data ?? []).map((s: any) => s.id);

      let quizzes: any[] = [];
      let assignments: any[] = [];
      if (sectionIds.length > 0) {
        const { data: q } = await supabase.from('quizzes').select('*').in('section_id', sectionIds).order('sort_order');
        quizzes = q ?? [];
        const { data: a } = await supabase.from('assignments').select('*').in('section_id', sectionIds).order('sort_order');
        assignments = a ?? [];
      }

      return (data ?? []).map((s: any) => ({
        ...s,
        lessons: (s.lessons ?? []).sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
        quizzes: quizzes.filter((q) => q.section_id === s.id),
        assignments: assignments.filter((a) => a.section_id === s.id),
      }));
    },
  });

  const addSection = async () => {
    const { error } = await supabase.from('course_sections').insert({
      course_id: courseId,
      title: `Topic ${sections.length + 1}`,
      sort_order: sections.length,
    });
    if (!error) refetch();
  };

  const updateSectionTitle = async (id: string, title: string) => {
    await supabase.from('course_sections').update({ title }).eq('id', id);
  };

  const deleteSection = async (id: string) => {
    await supabase.from('course_sections').delete().eq('id', id);
    refetch();
  };

  const saveLesson = async (sectionId: string, data: any, existingId?: string) => {
    if (existingId) {
      await supabase.from('lessons').update(data).eq('id', existingId);
    } else {
      const section = sections.find((s: any) => s.id === sectionId);
      await supabase.from('lessons').insert({ ...data, section_id: sectionId, sort_order: section?.lessons?.length || 0 });
    }
    refetch();
    toast.success(existingId ? 'Lesson updated' : 'Lesson added');
  };

  const deleteLesson = async (id: string) => {
    await supabase.from('lessons').delete().eq('id', id);
    refetch();
  };

  const saveQuiz = async (sectionId: string, quizInfo: any, questions: any[], existingId?: string) => {
    let quizId = existingId;
    if (existingId) {
      await supabase.from('quizzes').update({ ...quizInfo, time_limit_minutes: quizInfo.time_limit_minutes ? Number(quizInfo.time_limit_minutes) : null }).eq('id', existingId);
    } else {
      const section = sections.find((s: any) => s.id === sectionId);
      const { data } = await supabase.from('quizzes').insert({
        ...quizInfo,
        time_limit_minutes: quizInfo.time_limit_minutes ? Number(quizInfo.time_limit_minutes) : null,
        course_id: courseId,
        section_id: sectionId,
        sort_order: section?.quizzes?.length || 0,
      }).select().single();
      quizId = data?.id;
    }

    if (quizId && questions.length > 0) {
      if (existingId) {
        await supabase.from('quiz_questions').delete().eq('quiz_id', quizId);
      }
      const qRows = questions.map((q, i) => ({
        quiz_id: quizId!,
        question_text: q.question_text,
        question_type: q.question_type,
        options: q.options,
        correct_answer: q.correct_answer,
        explanation: q.explanation || null,
        points: q.points || 1,
        sort_order: i,
      }));
      await supabase.from('quiz_questions').insert(qRows);
    }
    refetch();
    toast.success(existingId ? 'Quiz updated' : 'Quiz added');
  };

  const deleteQuiz = async (id: string) => {
    await supabase.from('quiz_questions').delete().eq('quiz_id', id);
    await supabase.from('quizzes').delete().eq('id', id);
    refetch();
  };

  const saveAssignment = async (sectionId: string, data: any, existingId?: string) => {
    if (existingId) {
      await supabase.from('assignments').update(data).eq('id', existingId);
    } else {
      const section = sections.find((s: any) => s.id === sectionId);
      await supabase.from('assignments').insert({ ...data, course_id: courseId, section_id: sectionId, sort_order: section?.assignments?.length || 0 });
    }
    refetch();
    toast.success(existingId ? 'Assignment updated' : 'Assignment added');
  };

  const deleteAssignment = async (id: string) => {
    await supabase.from('assignments').delete().eq('id', id);
    refetch();
  };

  const openEditQuiz = async (quiz: any) => {
    const { data: questions } = await supabase.from('quiz_questions').select('*').eq('quiz_id', quiz.id).order('sort_order');
    setQuizModal({ open: true, sectionId: quiz.section_id, quiz, questions: questions ?? [] });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-heading font-bold text-lg">Course Curriculum</h3>
        <Button onClick={addSection} className="bg-accent hover:bg-accent-hover text-accent-foreground gap-2">
          <Plus className="h-4 w-4" /> Add New Topic
        </Button>
      </div>

      {sections.length === 0 ? (
        <div className="border-2 border-dashed rounded-xl p-12 text-center">
          <p className="text-muted-foreground">No topics yet. Click "Add New Topic" to build your curriculum.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sections.map((section: any) => (
            <Collapsible key={section.id} defaultOpen>
              <div className="border rounded-xl bg-card overflow-hidden">
                <CollapsibleTrigger className="flex items-center gap-2 w-full p-4 hover:bg-muted/30 transition-colors">
                  <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab shrink-0" />
                  <Input
                    value={section.title}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => updateSectionTitle(section.id, e.target.value)}
                    className="flex-1 h-8 text-sm font-semibold border-0 bg-transparent p-0 focus-visible:ring-0 font-heading"
                  />
                  <span className="text-xs text-muted-foreground shrink-0">
                    {section.lessons.length} lessons · {section.quizzes.length} quizzes · {section.assignments.length} assignments
                  </span>
                  <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={(e) => { e.stopPropagation(); deleteSection(section.id); }}>
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                  <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 transition-transform" />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="px-4 pb-4 space-y-2">
                    {/* Lessons */}
                    {section.lessons.map((lesson: any) => (
                      <div key={lesson.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/20 border group">
                        <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                        <Video className="h-4 w-4 text-primary shrink-0" />
                        <span className="flex-1 text-sm font-medium">{lesson.title}</span>
                        <span className="text-xs text-muted-foreground">{lesson.duration_minutes || 0} min</span>
                        {lesson.is_preview && <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">Preview</span>}
                        <Button size="icon" variant="ghost" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={() => setLessonModal({ open: true, sectionId: section.id, lesson })}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={() => deleteLesson(lesson.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    ))}

                    {/* Quizzes */}
                    {section.quizzes.map((quiz: any) => (
                      <div key={quiz.id} className="flex items-center gap-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/20 border group">
                        <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                        <FileQuestion className="h-4 w-4 text-blue-600 shrink-0" />
                        <span className="flex-1 text-sm font-medium">{quiz.title}</span>
                        <span className="text-xs text-muted-foreground">{quiz.pass_percentage}% pass</span>
                        <Button size="icon" variant="ghost" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={() => openEditQuiz(quiz)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={() => deleteQuiz(quiz.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    ))}

                    {/* Assignments */}
                    {section.assignments.map((assignment: any) => (
                      <div key={assignment.id} className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border group">
                        <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                        <ClipboardList className="h-4 w-4 text-amber-600 shrink-0" />
                        <span className="flex-1 text-sm font-medium">{assignment.title}</span>
                        <span className="text-xs text-muted-foreground">{assignment.max_score} marks</span>
                        <Button size="icon" variant="ghost" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={() => setAssignmentModal({ open: true, sectionId: section.id, assignment })}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={() => deleteAssignment(assignment.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    ))}

                    {/* Action buttons */}
                    <div className="flex gap-2 pt-2">
                      <Button variant="outline" size="sm" className="gap-1.5 text-xs rounded-full" onClick={() => setLessonModal({ open: true, sectionId: section.id })}>
                        <Plus className="h-3 w-3" /> Lesson
                      </Button>
                      <Button variant="outline" size="sm" className="gap-1.5 text-xs rounded-full" onClick={() => setQuizModal({ open: true, sectionId: section.id })}>
                        <Plus className="h-3 w-3" /> Quiz
                      </Button>
                      <Button variant="outline" size="sm" className="gap-1.5 text-xs rounded-full" onClick={() => setAssignmentModal({ open: true, sectionId: section.id })}>
                        <Plus className="h-3 w-3" /> Assignment
                      </Button>
                    </div>
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          ))}
        </div>
      )}

      {/* Modals */}
      {lessonModal.open && (
        <LessonModal
          open={lessonModal.open}
          onClose={() => setLessonModal({ open: false, sectionId: '' })}
          lesson={lessonModal.lesson}
          onSave={(data) => saveLesson(lessonModal.sectionId, data, lessonModal.lesson?.id)}
        />
      )}
      {quizModal.open && (
        <QuizBuilderModal
          open={quizModal.open}
          onClose={() => setQuizModal({ open: false, sectionId: '' })}
          quiz={quizModal.quiz}
          existingQuestions={quizModal.questions}
          onSave={(info, questions) => saveQuiz(quizModal.sectionId, info, questions, quizModal.quiz?.id)}
        />
      )}
      {assignmentModal.open && (
        <AssignmentModal
          open={assignmentModal.open}
          onClose={() => setAssignmentModal({ open: false, sectionId: '' })}
          assignment={assignmentModal.assignment}
          onSave={(data) => saveAssignment(assignmentModal.sectionId, data, assignmentModal.assignment?.id)}
        />
      )}
    </div>
  );
};

export default CurriculumBuilder;
