import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { ArrowLeft, Download, Eye, CheckCircle2, XCircle, Clock, MessageSquare, Save } from 'lucide-react';
import { format } from 'date-fns';

interface Props {
  quizId: string;
  onBack: () => void;
}

const QuizResultsBoard = ({ quizId, onBack }: Props) => {
  const qc = useQueryClient();
  const [justifyView, setJustifyView] = useState<any>(null);
  const [feedback, setFeedback] = useState('');
  const [overrides, setOverrides] = useState<Record<string, number>>({});

  const { data: quiz } = useQuery({
    queryKey: ['quiz-results-quiz', quizId],
    queryFn: async () => {
      const { data } = await supabase.from('quizzes').select('*, courses!quizzes_course_id_fkey(title)').eq('id', quizId).single();
      return data;
    },
  });

  const { data: questions = [] } = useQuery({
    queryKey: ['quiz-results-questions', quizId],
    queryFn: async () => {
      const { data } = await supabase.from('quiz_questions').select('*').eq('quiz_id', quizId).order('sort_order');
      return data ?? [];
    },
  });

  const { data: attempts = [] } = useQuery({
    queryKey: ['quiz-results-attempts', quizId],
    queryFn: async () => {
      const { data } = await supabase.from('quiz_attempts').select('*, user_profiles!quiz_attempts_user_id_fkey(full_name)').eq('quiz_id', quizId).order('started_at', { ascending: false });
      return data ?? [];
    },
  });

  const saveFeedback = useMutation({
    mutationFn: async ({ attemptId, fb, mo }: { attemptId: string; fb: string; mo: Record<string, number> }) => {
      let newScore = 0;
      let totalPoints = 0;
      questions.forEach((q: any) => {
        if (q.is_instruction) return;
        totalPoints += q.points || 1;
        const override = mo[q.id];
        if (override !== undefined) {
          newScore += override;
        } else {
          const userAns = justifyView?.answers?.[q.id] || '';
          if (userAns.trim().toLowerCase() === q.correct_answer?.trim().toLowerCase()) {
            newScore += q.points || 1;
          }
        }
      });
      const percentage = totalPoints > 0 ? Math.round((newScore / totalPoints) * 100) : 0;
      const passed = percentage >= (quiz?.pass_percentage || 60);
      const { error } = await supabase.from('quiz_attempts').update({
        admin_feedback: fb, manual_overrides: mo, score: newScore,
        percentage, passed, total_points: totalPoints,
      }).eq('id', attemptId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quiz-results-attempts'] });
      toast.success('Feedback saved');
      setJustifyView(null);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const exportCSV = () => {
    const headers = ['Student', 'Score', 'Total', 'Percentage', 'Passed', 'Time Spent', 'Date', 'Feedback'];
    const rows = attempts.map((a: any) => [
      a.user_profiles?.full_name || 'Unknown', a.score, a.total_points, `${a.percentage}%`,
      a.passed ? 'Yes' : 'No', a.time_spent_seconds ? `${Math.round(a.time_spent_seconds / 60)}m` : '-',
      a.completed_at ? format(new Date(a.completed_at), 'yyyy-MM-dd HH:mm') : 'In progress',
      a.admin_feedback || '',
    ]);
    const csv = [headers, ...rows].map(r => r.map((c: any) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `quiz-results-${quizId}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const openJustify = (attempt: any) => {
    setJustifyView(attempt);
    setFeedback(attempt.admin_feedback || '');
    setOverrides(attempt.manual_overrides && typeof attempt.manual_overrides === 'object' ? attempt.manual_overrides : {});
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="h-4 w-4 mr-1" /> Back</Button>
        <div className="flex-1">
          <h2 className="font-heading font-bold text-lg">{quiz?.title || 'Quiz'} — Results</h2>
          <p className="text-xs text-muted-foreground">{quiz?.courses?.title} · {attempts.length} submissions</p>
        </div>
        <Button variant="outline" size="sm" className="gap-1" onClick={exportCSV}>
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Result</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Feedback</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {attempts.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No submissions yet.</TableCell></TableRow>
              ) : attempts.map((a: any) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium text-sm">{a.user_profiles?.full_name || 'Unknown'}</TableCell>
                  <TableCell className="text-sm">{a.score}/{a.total_points} ({a.percentage}%)</TableCell>
                  <TableCell>
                    {a.passed ? (
                      <Badge variant="default" className="gap-1 text-xs"><CheckCircle2 className="h-3 w-3" /> Passed</Badge>
                    ) : (
                      <Badge variant="destructive" className="gap-1 text-xs"><XCircle className="h-3 w-3" /> Failed</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {a.time_spent_seconds ? `${Math.round(a.time_spent_seconds / 60)}m` : '-'}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {a.completed_at ? format(new Date(a.completed_at), 'MMM d, HH:mm') : 'In progress'}
                  </TableCell>
                  <TableCell>
                    {a.admin_feedback ? <MessageSquare className="h-3.5 w-3.5 text-primary" /> : <span className="text-xs text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => openJustify(a)}>
                      <Eye className="h-3 w-3" /> Justify
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Justify Dialog */}
      <Dialog open={!!justifyView} onOpenChange={o => !o && setJustifyView(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review — {justifyView?.user_profiles?.full_name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {questions.map((q: any, idx: number) => {
              if (q.is_instruction) return (
                <div key={q.id} className="p-3 bg-muted/50 rounded-lg text-sm italic">📋 {q.question_text}</div>
              );
              const userAns = justifyView?.answers?.[q.id] || '';
              const isCorrect = userAns.trim().toLowerCase() === q.correct_answer?.trim().toLowerCase();
              const hasOverride = overrides[q.id] !== undefined;
              return (
                <div key={q.id} className={`p-3 rounded-lg border ${isCorrect ? 'border-green-200 bg-green-50/50 dark:bg-green-950/10' : 'border-red-200 bg-red-50/50 dark:bg-red-950/10'}`}>
                  <p className="font-medium text-sm">Q{idx + 1}. {q.question_text}</p>
                  <p className="text-sm mt-1">Answer: <span className={isCorrect ? 'text-green-600 font-medium' : 'text-destructive font-medium'}>{userAns || '(empty)'}</span></p>
                  {!isCorrect && <p className="text-sm text-green-600">Correct: {q.correct_answer}</p>}
                  {(q.question_type === 'short_answer' || !isCorrect) && (
                    <div className="mt-2 flex items-center gap-2">
                      <Label className="text-xs whitespace-nowrap">Override Score:</Label>
                      <Input type="number" className="h-7 w-20 text-xs" value={overrides[q.id] ?? ''} placeholder={String(q.points || 1)}
                        onChange={e => setOverrides(prev => {
                          const val = e.target.value;
                          if (val === '') { const { [q.id]: _, ...rest } = prev; return rest; }
                          return { ...prev, [q.id]: Number(val) };
                        })} />
                      <span className="text-xs text-muted-foreground">/ {q.points || 1}</span>
                    </div>
                  )}
                </div>
              );
            })}

            <div>
              <Label className="text-xs">Admin Justification / Feedback</Label>
              <Textarea value={feedback} onChange={e => setFeedback(e.target.value)} rows={3} placeholder="Explain score adjustments or provide feedback..." />
            </div>

            <Button className="w-full gap-1 bg-accent hover:bg-accent/90 text-accent-foreground"
              onClick={() => saveFeedback.mutate({ attemptId: justifyView.id, fb: feedback, mo: overrides })}
              disabled={saveFeedback.isPending}>
              <Save className="h-4 w-4" /> {saveFeedback.isPending ? 'Saving...' : 'Save Feedback & Overrides'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default QuizResultsBoard;
