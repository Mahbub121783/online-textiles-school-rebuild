import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ClipboardList, Upload, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

const AssignmentsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: enrollments = [] } = useQuery({
    queryKey: ['my-enrollments-ids', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from('enrollments')
        .select('course_id')
        .eq('user_id', user!.id);
      return data ?? [];
    },
  });

  const courseIds = enrollments.map((e: any) => e.course_id);

  const { data: assignments = [], isLoading } = useQuery({
    queryKey: ['my-assignments', courseIds],
    enabled: courseIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from('assignments')
        .select('*, courses(title, slug)')
        .eq('is_published', true)
        .in('course_id', courseIds)
        .order('created_at', { ascending: false });
      return data ?? [];
    },
  });

  const { data: submissions = [] } = useQuery({
    queryKey: ['my-submissions', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from('assignment_submissions')
        .select('*')
        .eq('user_id', user!.id);
      return data ?? [];
    },
  });

  const submissionMap = new Map(submissions.map((s: any) => [s.assignment_id, s]));

  const statusConfig: Record<string, { label: string; icon: any; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
    submitted: { label: 'Submitted', icon: Clock, variant: 'secondary' },
    graded: { label: 'Graded', icon: CheckCircle2, variant: 'default' },
    returned: { label: 'Returned', icon: AlertCircle, variant: 'destructive' },
    resubmitted: { label: 'Resubmitted', icon: Clock, variant: 'outline' },
  };

  if (isLoading) {
    return <div className="animate-pulse text-muted-foreground py-12 text-center">Loading assignments...</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="font-heading text-2xl font-bold">Assignments</h2>

      {assignments.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <ClipboardList className="h-16 w-16 mx-auto mb-4 text-muted" />
          <h3 className="font-heading font-bold text-lg mb-2">No assignments yet</h3>
          <p>Assignments from your enrolled courses will appear here.</p>
        </div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Assignment</TableHead>
                <TableHead className="hidden sm:table-cell">Course</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Score</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assignments.map((assignment: any) => {
                const sub = submissionMap.get(assignment.id);
                const status = sub ? statusConfig[sub.status] || statusConfig.submitted : null;
                return (
                  <TableRow key={assignment.id}>
                    <TableCell>
                      <p className="font-medium text-sm">{assignment.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{assignment.description}</p>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                      {assignment.courses?.title}
                    </TableCell>
                    <TableCell>
                      {status ? (
                        <Badge variant={status.variant} className="gap-1">
                          <status.icon className="h-3 w-3" /> {status.label}
                        </Badge>
                      ) : (
                        <Badge variant="outline">Pending</Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {sub?.score !== null && sub?.score !== undefined ? `${sub.score}/${assignment.max_score}` : '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant={sub ? 'outline' : 'default'}
                        onClick={() => navigate(`/assignment/${assignment.id}`)}
                      >
                        {sub ? 'View' : 'Submit'}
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

export default AssignmentsPage;
