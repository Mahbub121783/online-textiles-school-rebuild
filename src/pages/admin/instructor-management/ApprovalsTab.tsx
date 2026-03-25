import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, XCircle, UserPlus } from 'lucide-react';
import { format } from 'date-fns';

const ApprovalsTab = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: pendingInstructors, isLoading } = useQuery({
    queryKey: ['pending-instructors'],
    queryFn: async () => {
      // Get users with instructor role who are not yet active
      const { data: roles } = await supabase
        .from('user_roles')
        .select('user_id, assigned_at')
        .eq('role', 'instructor');

      if (!roles?.length) return [];

      const userIds = roles.map(r => r.user_id);
      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('*')
        .in('id', userIds);

      return (profiles || []).map(p => ({
        ...p,
        assigned_at: roles.find(r => r.user_id === p.id)?.assigned_at,
        status: p.is_active ? 'approved' : 'pending',
      }));
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('user_profiles')
        .update({ is_active: true })
        .eq('id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-instructors'] });
      toast({
        title: 'Approved: Welcome email generating...',
        description: 'Instructor has been approved and notified.',
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (userId: string) => {
      // Remove instructor role
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId)
        .eq('role', 'instructor');
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-instructors'] });
      toast({
        title: 'Instructor Rejected',
        description: 'Application has been rejected.',
        variant: 'destructive',
      });
    },
  });

  const pending = pendingInstructors?.filter(i => i.status === 'pending') || [];
  const approved = pendingInstructors?.filter(i => i.status === 'approved') || [];

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-secondary border-none">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <UserPlus className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold font-heading">{pending.length}</p>
                <p className="text-sm text-muted-foreground">Pending Approvals</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-secondary border-none">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <CheckCircle className="h-8 w-8 text-success" />
              <div>
                <p className="text-2xl font-bold font-heading">{approved.length}</p>
                <p className="text-sm text-muted-foreground">Active Instructors</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-secondary border-none">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <XCircle className="h-8 w-8 text-accent" />
              <div>
                <p className="text-2xl font-bold font-heading">{pendingInstructors?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Total Applicants</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Table */}
      <Card className="bg-secondary/50 border-none">
        <CardHeader>
          <CardTitle className="font-heading text-lg">Pending Applications</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading...</p>
          ) : pending.length === 0 ? (
            <p className="text-muted-foreground text-sm">No pending applications.</p>
          ) : (
            <div className="rounded-lg overflow-hidden bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Applicant Name</TableHead>
                    <TableHead>Field of Expertise</TableHead>
                    <TableHead>Applied Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pending.map((instructor) => (
                    <TableRow key={instructor.id}>
                      <TableCell className="font-medium">{instructor.full_name || 'N/A'}</TableCell>
                      <TableCell>{instructor.occupation || instructor.current_job || 'Not specified'}</TableCell>
                      <TableCell>
                        {instructor.assigned_at
                          ? format(new Date(instructor.assigned_at), 'MMM dd, yyyy')
                          : 'N/A'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-warning/10 text-warning border-warning/30">
                          Pending
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-success hover:text-success hover:bg-success/10"
                          onClick={() => approveMutation.mutate(instructor.id)}
                          disabled={approveMutation.isPending}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Approve & Email
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-accent hover:text-accent hover:bg-accent/10"
                          onClick={() => rejectMutation.mutate(instructor.id)}
                          disabled={rejectMutation.isPending}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Reject
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ApprovalsTab;
