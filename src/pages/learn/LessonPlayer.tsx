import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useMarkLessonComplete, useLessonProgress, useIsEnrolled } from '@/hooks/useEnrollments';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronLeft, ChevronRight, CheckCircle2, Circle, Play, FileText, Download, Menu, X } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

const LessonPlayer = () => {
  const { courseSlug, lessonId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Fetch course by slug
  const { data: course } = useQuery({
    queryKey: ['course-by-slug', courseSlug],
    queryFn: async () => {
      const { data } = await supabase.from('courses').select('*').eq('slug', courseSlug!).single();
      return data;
    },
    enabled: !!courseSlug,
  });

  const { data: isEnrolled } = useIsEnrolled(course?.id);

  // Fetch curriculum
  const { data: sections = [] } = useQuery({
    queryKey: ['course-curriculum', course?.id],
    enabled: !!course?.id,
    queryFn: async () => {
      const { data: secs } = await supabase
        .from('course_sections')
        .select('*, lessons(*)')
        .eq('course_id', course!.id)
        .order('sort_order');
      return (secs ?? []).map((s: any) => ({
        ...s,
        lessons: (s.lessons ?? []).sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
      }));
    },
  });

  const { data: progressData = [] } = useLessonProgress(course?.id);
  const markComplete = useMarkLessonComplete();

  const allLessons = useMemo(() => sections.flatMap((s: any) => s.lessons), [sections]);
  const currentLesson = allLessons.find((l: any) => l.id === lessonId);
  const currentIndex = allLessons.findIndex((l: any) => l.id === lessonId);
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;

  const completedIds = new Set(progressData.filter((p: any) => p.completed).map((p: any) => p.lesson_id));
  const isCurrentCompleted = lessonId ? completedIds.has(lessonId) : false;

  const getEmbedUrl = (lesson: any) => {
    if (!lesson?.video_url) return null;
    const url = lesson.video_url;
    if (lesson.video_platform === 'youtube' || url.includes('youtube') || url.includes('youtu.be')) {
      const match = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      return match ? `https://www.youtube.com/embed/${match[1]}` : url;
    }
    if (lesson.video_platform === 'vimeo' || url.includes('vimeo')) {
      const match = url.match(/vimeo\.com\/(\d+)/);
      return match ? `https://player.vimeo.com/video/${match[1]}` : url;
    }
    return url;
  };

  const handleMarkComplete = () => {
    if (!lessonId || !course?.id) return;
    markComplete.mutate(
      { lessonId, courseId: course.id },
      {
        onSuccess: () => {
          toast({ title: 'Lesson completed!', description: nextLesson ? 'Moving to next lesson...' : 'Congratulations!' });
          if (nextLesson) {
            setTimeout(() => navigate(`/learn/${courseSlug}/${nextLesson.id}`), 800);
          }
        },
      }
    );
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center animate-pulse">Loading...</div>;
  if (!user) return <Navigate to={`/auth/login?redirect=/learn/${courseSlug}/${lessonId}`} replace />;

  const embedUrl = getEmbedUrl(currentLesson);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top bar */}
      <header className="h-12 bg-card border-b flex items-center px-4 gap-3 shrink-0 z-40">
        <Button variant="ghost" size="icon" onClick={() => navigate(`/courses/${courseSlug}`)}>
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <h1 className="font-heading font-semibold text-sm truncate flex-1">{course?.title}</h1>
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(!sidebarOpen)}>
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main content */}
        <div className="flex-1 flex flex-col overflow-y-auto">
          {/* Video */}
          <div className="aspect-video bg-black w-full">
            {embedUrl ? (
              <iframe src={embedUrl} className="w-full h-full" allowFullScreen allow="autoplay; encrypted-media" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                <Play className="h-16 w-16 opacity-30" />
              </div>
            )}
          </div>

          {/* Lesson info */}
          <div className="p-4 md:p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-heading text-xl font-bold">{currentLesson?.title || 'Select a lesson'}</h2>
                {currentLesson?.duration_minutes && (
                  <p className="text-sm text-muted-foreground mt-1">{currentLesson.duration_minutes} min</p>
                )}
              </div>
              {!isCurrentCompleted && currentLesson && (
                <Button
                  onClick={handleMarkComplete}
                  disabled={markComplete.isPending}
                  className="bg-accent hover:bg-accent-hover text-accent-foreground shrink-0"
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Mark Complete
                </Button>
              )}
              {isCurrentCompleted && (
                <span className="text-sm font-medium text-green-600 flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4" /> Completed
                </span>
              )}
            </div>

            {currentLesson?.description && (
              <div className="prose prose-sm max-w-none text-muted-foreground">
                <p>{currentLesson.description}</p>
              </div>
            )}

            {currentLesson?.instructor_notes && (
              <div className="bg-muted/50 rounded-lg p-4">
                <h4 className="font-medium text-sm mb-1 flex items-center gap-2"><FileText className="h-4 w-4" /> Instructor Notes</h4>
                <p className="text-sm text-muted-foreground">{currentLesson.instructor_notes}</p>
              </div>
            )}

            {currentLesson?.resource_url && (
              <a href={currentLesson.resource_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-primary hover:underline">
                <Download className="h-4 w-4" /> Download Resources
              </a>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between border-t pt-4">
              <Button
                variant="outline"
                disabled={!prevLesson}
                onClick={() => prevLesson && navigate(`/learn/${courseSlug}/${prevLesson.id}`)}
              >
                <ChevronLeft className="h-4 w-4 mr-1" /> Previous
              </Button>
              <span className="text-xs text-muted-foreground">
                {currentIndex + 1} / {allLessons.length}
              </span>
              <Button
                variant="outline"
                disabled={!nextLesson}
                onClick={() => nextLesson && navigate(`/learn/${courseSlug}/${nextLesson.id}`)}
              >
                Next <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        </div>

        {/* Sidebar curriculum */}
        {sidebarOpen && (
          <aside className="w-80 border-l bg-card overflow-y-auto shrink-0 hidden lg:block">
            <div className="p-4">
              <h3 className="font-heading font-bold text-sm mb-3">Course Content</h3>
              <p className="text-xs text-muted-foreground mb-4">
                {completedIds.size}/{allLessons.length} completed
              </p>
              <div className="space-y-1">
                {sections.map((section: any) => (
                  <Collapsible key={section.id} defaultOpen>
                    <CollapsibleTrigger className="flex items-center justify-between w-full px-2 py-2 text-sm font-medium rounded hover:bg-muted">
                      <span className="truncate text-left">{section.title}</span>
                      <ChevronDown className="h-4 w-4 shrink-0" />
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="ml-2 space-y-0.5">
                        {section.lessons.map((lesson: any) => {
                          const isActive = lesson.id === lessonId;
                          const done = completedIds.has(lesson.id);
                          return (
                            <button
                              key={lesson.id}
                              onClick={() => navigate(`/learn/${courseSlug}/${lesson.id}`)}
                              className={`flex items-center gap-2 w-full px-2 py-1.5 rounded text-xs text-left transition-colors ${
                                isActive ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted text-muted-foreground'
                              }`}
                            >
                              {done ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-green-600 shrink-0" />
                              ) : (
                                <Circle className="h-3.5 w-3.5 shrink-0" />
                              )}
                              <span className="truncate">{lesson.title}</span>
                              {lesson.duration_minutes > 0 && (
                                <span className="ml-auto text-[10px] opacity-60">{lesson.duration_minutes}m</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};

export default LessonPlayer;
