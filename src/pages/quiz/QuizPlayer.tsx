import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Clock, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import UtilityBar from '@/components/layout/UtilityBar';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import BottomNav from '@/components/layout/BottomNav';

const QuizPlayer = () => {
  const { quizId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  const { data: quiz } = useQuery({
    queryKey: ['quiz', quizId],
    queryFn: async () => {
      const { data } = await supabase.from('quizzes').select('*').eq('id', quizId!).single();
      return data;
    },
    enabled: !!quizId,
  });

  const { data: questions = [] } = useQuery({
    queryKey: ['quiz-questions', quizId],
    queryFn: async () => {
      const { data } = await supabase
        .from('quiz_questions')
        .select('*')
        .eq('quiz_id', quizId!)
        .order('sort_order');
      return data ?? [];
    },
    enabled: !!quizId,
  });

  const { data: previousAttempts = [] } = useQuery({
    queryKey: ['quiz-attempts', quizId, user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('quiz_attempts')
        .select('*')
        .eq('quiz_id', quizId!)
        .eq('user_id', user!.id)
        .order('started_at', { ascending: false });
      return data ?? [];
    },
    enabled: !!quizId && !!user,
  });

  // Timer
  useEffect(() => {
    if (quiz?.time_limit_minutes && !submitted && timeLeft === null) {
      setTimeLeft(quiz.time_limit_minutes * 60);
    }
  }, [quiz, submitted, timeLeft]);

  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0 || submitted) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev !== null && prev <= 1) {
          handleSubmit();
          return 0;
        }
        return prev !== null ? prev - 1 : null;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, submitted]);

  const submitQuiz = useMutation({
    mutationFn: async () => {
      let score = 0;
      let totalPoints = 0;
      questions.forEach((q: any) => {
        totalPoints += q.points || 1;
        if (answers[q.id]?.trim().toLowerCase() === q.correct_answer?.trim().toLowerCase()) {
          score += q.points || 1;
        }
      });
      const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
      const passed = percentage >= (quiz?.pass_percentage || 60);

      const { data, error } = await supabase
        .from('quiz_attempts')
        .insert({
          quiz_id: quizId!,
          user_id: user!.id,
          answers,
          score,
          total_points: totalPoints,
          percentage,
          passed,
          completed_at: new Date().toISOString(),
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setResult(data);
      setSubmitted(true);
      qc.invalidateQueries({ queryKey: ['quiz-attempts'] });
      toast({
        title: data.passed ? '🎉 Quiz Passed!' : 'Quiz Completed',
        description: `Score: ${data.score}/${data.total_points} (${data.percentage}%)`,
      });
    },
  });

  const handleSubmit = () => {
    if (!submitted) submitQuiz.mutate();
  };

  const attemptsUsed = previousAttempts.filter((a: any) => a.completed_at).length;
  const canAttempt = !quiz?.max_attempts || attemptsUsed < quiz.max_attempts;
  const bestAttempt = previousAttempts.reduce((best: any, a: any) => (!best || (a.percentage || 0) > (best.percentage || 0) ? a : best), null);

  const q = questions[currentQ];
  const options: string[] = q?.options ? (Array.isArray(q.options) ? q.options : JSON.parse(q.options as string)) : [];

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <div className="min-h-screen flex flex-col">
      <UtilityBar /><Header />
      <main className="flex-1 pb-14 lg:pb-0">
        <div className="container py-6 max-w-3xl">
          <Button variant="ghost" className="mb-4" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Button>

          <div className="bg-card border rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="font-heading text-xl font-bold">{quiz?.title}</h1>
                {quiz?.description && <p className="text-sm text-muted-foreground mt-1">{quiz.description}</p>}
              </div>
              {timeLeft !== null && !submitted && (
                <Badge variant="outline" className="gap-1 text-base">
                  <Clock className="h-4 w-4" /> {formatTime(timeLeft)}
                </Badge>
              )}
            </div>

            {/* Previous attempts summary */}
            {attemptsUsed > 0 && !submitted && (
              <div className="mb-4 p-3 bg-muted/50 rounded-lg text-sm">
                <p>Attempts: {attemptsUsed}/{quiz?.max_attempts || '∞'} · Best: {bestAttempt?.percentage || 0}%</p>
              </div>
            )}

            {submitted && result ? (
              /* Results view */
              <div className="space-y-6">
                <div className={`text-center py-8 rounded-xl ${result.passed ? 'bg-green-50 dark:bg-green-950/20' : 'bg-red-50 dark:bg-red-950/20'}`}>
                  {result.passed ? (
                    <CheckCircle2 className="h-16 w-16 mx-auto mb-3 text-green-600" />
                  ) : (
                    <XCircle className="h-16 w-16 mx-auto mb-3 text-destructive" />
                  )}
                  <h2 className="font-heading text-2xl font-bold">{result.passed ? 'Congratulations!' : 'Keep Trying!'}</h2>
                  <p className="text-4xl font-bold mt-2">{result.percentage}%</p>
                  <p className="text-muted-foreground mt-1">{result.score}/{result.total_points} points</p>
                </div>

                {/* Review answers */}
                <div className="space-y-4">
                  <h3 className="font-heading font-bold">Review Answers</h3>
                  {questions.map((question: any, idx: number) => {
                    const userAnswer = answers[question.id] || '';
                    const isCorrect = userAnswer.trim().toLowerCase() === question.correct_answer.trim().toLowerCase();
                    return (
                      <div key={question.id} className={`p-4 rounded-lg border ${isCorrect ? 'border-green-200 bg-green-50/50 dark:bg-green-950/10' : 'border-red-200 bg-red-50/50 dark:bg-red-950/10'}`}>
                        <p className="font-medium text-sm mb-2">Q{idx + 1}. {question.question_text}</p>
                        <p className="text-sm">Your answer: <span className={isCorrect ? 'text-green-600 font-medium' : 'text-destructive font-medium'}>{userAnswer || '(no answer)'}</span></p>
                        {!isCorrect && <p className="text-sm text-green-600 mt-1">Correct: {question.correct_answer}</p>}
                        {question.explanation && <p className="text-xs text-muted-foreground mt-2 italic">{question.explanation}</p>}
                      </div>
                    );
                  })}
                </div>

                <div className="flex gap-3">
                  {canAttempt && !result.passed && (
                    <Button onClick={() => { setSubmitted(false); setResult(null); setAnswers({}); setCurrentQ(0); setTimeLeft(null); }}>
                      Retry Quiz
                    </Button>
                  )}
                  <Button variant="outline" onClick={() => navigate(-1)}>Back to Course</Button>
                </div>
              </div>
            ) : questions.length > 0 ? (
              /* Quiz in progress */
              <div className="space-y-6">
                <Progress value={((currentQ + 1) / questions.length) * 100} className="h-2" />
                <p className="text-xs text-muted-foreground text-right">Question {currentQ + 1} of {questions.length}</p>

                <div className="min-h-[200px]">
                  <h3 className="font-medium text-lg mb-4">
                    <span className="text-primary mr-2">Q{currentQ + 1}.</span>
                    {q?.question_text}
                  </h3>

                  {q?.question_type === 'true_false' ? (
                    <RadioGroup value={answers[q.id] || ''} onValueChange={(v) => setAnswers((prev) => ({ ...prev, [q.id]: v }))}>
                      {['True', 'False'].map((opt) => (
                        <div key={opt} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
                          <RadioGroupItem value={opt} id={opt} />
                          <Label htmlFor={opt} className="cursor-pointer flex-1">{opt}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  ) : q?.question_type === 'short_answer' ? (
                    <Input
                      placeholder="Type your answer..."
                      value={answers[q?.id] || ''}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      className="text-base"
                    />
                  ) : (
                    <RadioGroup value={answers[q?.id] || ''} onValueChange={(v) => setAnswers((prev) => ({ ...prev, [q.id]: v }))}>
                      {options.map((opt: string, i: number) => (
                        <div key={i} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
                          <RadioGroupItem value={opt} id={`opt-${i}`} />
                          <Label htmlFor={`opt-${i}`} className="cursor-pointer flex-1">{opt}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <Button variant="outline" disabled={currentQ === 0} onClick={() => setCurrentQ((p) => p - 1)}>Previous</Button>
                  {currentQ < questions.length - 1 ? (
                    <Button onClick={() => setCurrentQ((p) => p + 1)}>Next</Button>
                  ) : (
                    <Button className="bg-accent hover:bg-accent-hover text-accent-foreground" onClick={handleSubmit} disabled={submitQuiz.isPending}>
                      Submit Quiz
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <AlertTriangle className="h-12 w-12 mx-auto mb-3" />
                <p>No questions found for this quiz.</p>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer /><BottomNav />
    </div>
  );
};

export default QuizPlayer;
