import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle, XCircle, UserPlus, Search } from 'lucide-react';
import { format } from 'date-fns';

const ApprovalsTab = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: pendingInstructors, isLoading } = useQuery({
    queryKey: ['pending-instructors'],
    queryFn: async () => {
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
    mutationFn: async ({ userId, email }: { userId: string; email?: string }) => {
      const { error } = await supabase
        .from('user_profiles')
        .update({ is_active: true })
        .eq('id', userId);
      if (error) throw error;

      // Send welcome email via transactional email
      if (email) {
        await supabase.functions.invoke('send-transactional-email', {
          body: {
            templateName: 'instructor-welcome',
            recipientEmail: email,
            idempotencyKey: `instructor-welcome-${userId}`,
            templateData: { name: pendingInstructors?.find(i => i.id === userId)?.full_name || 'Instructor' },
          },
        });
      }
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

  const allInstructors = pendingInstructors || [];
  const pending = allInstructors.filter(i => i.status === 'pending');
  const approved = allInstructors.filter(i => i.status === 'approved');

  // Apply filters
  const filteredInstructors = allInstructors.filter(i => {
    const matchesSearch = !searchQuery ||
      (i.full_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (i.occupation || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (i.current_job || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || i.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
                <p className="text-2xl font-bold font-heading">{allInstructors.length}</p>
                <p className="text-sm text-muted-foreground">Total Applicants</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or expertise..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue placeholder="Filter status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card className="bg-secondary/50 border-none">
        <CardHeader>
          <CardTitle className="font-heading text-lg">
            Instructor Applications
            {searchQuery && <span className="text-sm font-normal text-muted-foreground ml-2">({filteredInstructors.length} results)</span>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading...</p>
          ) : filteredInstructors.length === 0 ? (
            <p className="text-muted-foreground text-sm">No applications found.</p>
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
                  {filteredInstructors.map((instructor) => (
                    <TableRow key={instructor.id}>
                      <TableCell className="font-medium">{instructor.full_name || 'N/A'}</TableCell>
                      <TableCell>{instructor.occupation || instructor.current_job || 'Not specified'}</TableCell>
                      <TableCell>
                        {instructor.assigned_at
                          ? format(new Date(instructor.assigned_at), 'MMM dd, yyyy')
                          : 'N/A'}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={instructor.status === 'pending'
                            ? 'bg-warning/10 text-warning border-warning/30'
                            : 'bg-success/10 text-success border-success/30'}
                        >
                          {instructor.status === 'pending' ? 'Pending' : 'Approved'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        {instructor.status === 'pending' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-success hover:text-success hover:bg-success/10"
                              onClick={() => approveMutation.mutate({ userId: instructor.id })}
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
                          </>
                        )}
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
