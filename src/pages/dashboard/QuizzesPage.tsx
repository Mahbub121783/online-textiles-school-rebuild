import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FileQuestion, CheckCircle2, XCircle, Clock } from 'lucide-react';

const QuizzesPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: enrollments = [] } = useQuery({
    queryKey: ['my-enrollments-ids', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from('enrollments').select('course_id').eq('user_id', user!.id);
      return data ?? [];
    },
  });

  const courseIds = enrollments.map((e: any) => e.course_id);

  const { data: quizzes = [], isLoading } = useQuery({
    queryKey: ['my-quizzes', courseIds],
    enabled: courseIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from('quizzes')
        .select('*, courses(title)')
        .eq('is_published', true)
        .in('course_id', courseIds)
        .order('sort_order');
      return data ?? [];
    },
  });

  const { data: attempts = [] } = useQuery({
    queryKey: ['all-quiz-attempts', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from('quiz_attempts')
        .select('quiz_id, percentage, passed, completed_at')
        .eq('user_id', user!.id)
        .order('percentage', { ascending: false });
      return data ?? [];
    },
  });

  const bestAttemptMap = new Map<string, any>();
  attempts.forEach((a: any) => {
    if (!bestAttemptMap.has(a.quiz_id) || (a.percentage || 0) > (bestAttemptMap.get(a.quiz_id)?.percentage || 0)) {
      bestAttemptMap.set(a.quiz_id, a);
    }
  });

  if (isLoading) {
    return <div className="animate-pulse text-muted-foreground py-12 text-center">Loading quizzes...</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="font-heading text-2xl font-bold">Quizzes</h2>

      {quizzes.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <FileQuestion className="h-16 w-16 mx-auto mb-4 text-muted" />
          <h3 className="font-heading font-bold text-lg mb-2">No quizzes available</h3>
          <p>Quizzes from your enrolled courses will appear here.</p>
        </div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quiz</TableHead>
                <TableHead className="hidden sm:table-cell">Course</TableHead>
                <TableHead>Best Score</TableHead>
                <TableHead className="hidden md:table-cell">Pass %</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {quizzes.map((quiz: any) => {
                const best = bestAttemptMap.get(quiz.id);
                return (
                  <TableRow key={quiz.id}>
                    <TableCell>
                      <p className="font-medium text-sm">{quiz.title}</p>
                      {quiz.time_limit_minutes && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3" /> {quiz.time_limit_minutes} min
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                      {quiz.courses?.title}
                    </TableCell>
                    <TableCell>
                      {best ? (
                        <div className="flex items-center gap-1.5">
                          {best.passed ? (
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                          ) : (
                            <XCircle className="h-4 w-4 text-destructive" />
                          )}
                          <span className="font-medium text-sm">{best.percentage}%</span>
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{quiz.pass_percentage}%</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" onClick={() => navigate(`/quiz/${quiz.id}`)}>
                        {best ? 'Retry' : 'Start'}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default QuizzesPage;
