import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Upload, CheckCircle2, MessageSquare } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import UtilityBar from '@/components/layout/UtilityBar';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import BottomNav from '@/components/layout/BottomNav';

const AssignmentSubmit = () => {
  const { assignmentId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [fileUrl, setFileUrl] = useState('');

  const { data: assignment } = useQuery({
    queryKey: ['assignment', assignmentId],
    queryFn: async () => {
      const { data } = await supabase.from('assignments').select('*, courses(title)').eq('id', assignmentId!).single();
      return data;
    },
    enabled: !!assignmentId,
  });

  const { data: submission } = useQuery({
    queryKey: ['submission', assignmentId, user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('assignment_submissions')
        .select('*')
        .eq('assignment_id', assignmentId!)
        .eq('user_id', user!.id)
        .maybeSingle();
      return data;
    },
    enabled: !!assignmentId && !!user,
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (submission) {
        const { error } = await supabase
          .from('assignment_submissions')
          .update({ submission_text: text, file_url: fileUrl || null, status: 'resubmitted', submitted_at: new Date().toISOString() })
          .eq('id', submission.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('assignment_submissions')
          .insert({
            assignment_id: assignmentId!,
            user_id: user!.id,
            submission_text: text,
            file_url: fileUrl || null,
          });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast({ title: 'Submitted!', description: 'Your assignment has been submitted successfully.' });
      qc.invalidateQueries({ queryKey: ['submission', assignmentId] });
      qc.invalidateQueries({ queryKey: ['my-submissions'] });
    },
  });

  // Pre-fill from existing submission
  useState(() => {
    if (submission) {
      setText(submission.submission_text || '');
      setFileUrl(submission.file_url || '');
    }
  });

  return (
    <div className="min-h-screen flex flex-col">
      <UtilityBar /><Header />
      <main className="flex-1 pb-14 lg:pb-0">
        <div className="container py-6 max-w-3xl">
          <Button variant="ghost" className="mb-4" onClick={() => navigate('/dashboard/assignments')}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Assignments
          </Button>

          <div className="bg-card border rounded-xl p-6 space-y-6">
            <div>
              <p className="text-xs text-muted-foreground mb-1">{assignment?.courses?.title}</p>
              <h1 className="font-heading text-xl font-bold">{assignment?.title}</h1>
              {assignment?.description && <p className="text-muted-foreground mt-2">{assignment.description}</p>}
            </div>

            {assignment?.instructions && (
              <div className="bg-muted/50 rounded-lg p-4">
                <h3 className="font-medium text-sm mb-2">Instructions</h3>
                <p className="text-sm text-muted-foreground whitespace-pre-line">{assignment.instructions}</p>
              </div>
            )}

            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>Max Score: <strong className="text-foreground">{assignment?.max_score}</strong></span>
              {assignment?.due_days && <span>Due: <strong className="text-foreground">{assignment.due_days} days</strong> after enrollment</span>}
            </div>

            {/* Graded feedback */}
            {submission?.status === 'graded' && (
              <div className="border rounded-lg p-4 space-y-2 bg-green-50/50 dark:bg-green-950/10">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <h3 className="font-heading font-bold">Graded</h3>
                  <Badge>{submission.score}/{assignment?.max_score}</Badge>
                </div>
                {submission.feedback && (
                  <div className="flex gap-2 mt-2">
                    <MessageSquare className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <p className="text-sm text-muted-foreground">{submission.feedback}</p>
                  </div>
                )}
              </div>
            )}

            {submission?.status === 'returned' && (
              <div className="border border-destructive/30 rounded-lg p-4 bg-red-50/50 dark:bg-red-950/10">
                <h3 className="font-heading font-bold text-destructive mb-1">Returned for Revision</h3>
                {submission.feedback && <p className="text-sm text-muted-foreground">{submission.feedback}</p>}
              </div>
            )}

            {/* Submission form */}
            {(!submission || submission.status === 'returned') && (
              <div className="space-y-4 border-t pt-4">
                <h3 className="font-heading font-bold">Your Submission</h3>
                <div className="space-y-2">
                  <Label>Answer / Write-up</Label>
                  <Textarea
                    placeholder="Write your submission here..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    rows={8}
                  />
                </div>
                <div className="space-y-2">
                  <Label>File URL (optional)</Label>
                  <Input
                    placeholder="Paste a Google Drive, Dropbox, or direct link..."
                    value={fileUrl}
                    onChange={(e) => setFileUrl(e.target.value)}
                  />
                </div>
                <Button
                  className="bg-accent hover:bg-accent-hover text-accent-foreground gap-2"
                  onClick={() => submitMutation.mutate()}
                  disabled={submitMutation.isPending || !text.trim()}
                >
                  <Upload className="h-4 w-4" />
                  {submission ? 'Resubmit' : 'Submit Assignment'}
                </Button>
              </div>
            )}

            {submission && submission.status !== 'returned' && (
              <div className="border-t pt-4">
                <h3 className="font-heading font-bold text-sm mb-2">Your Submission</h3>
                <p className="text-sm text-muted-foreground whitespace-pre-line">{submission.submission_text}</p>
                {submission.file_url && (
                  <a href={submission.file_url} target="_blank" rel="noreferrer" className="text-sm text-primary hover:underline mt-2 inline-block">
                    View attached file
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer /><BottomNav />
    </div>
  );
};

export default AssignmentSubmit;
