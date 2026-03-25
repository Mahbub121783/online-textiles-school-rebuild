import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Check, X, Eye, Pencil } from 'lucide-react';

const AdminCourses = () => {
  const [tab, setTab] = useState('pending');
  const [rejectDialog, setRejectDialog] = useState<{ open: boolean; courseId: string }>({ open: false, courseId: '' });
  const [rejectionReason, setRejectionReason] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: courses, isLoading } = useQuery({
    queryKey: ['admin-courses', tab],
    queryFn: async () => {
      let query = supabase.from('courses').select('*, user_profiles!courses_instructor_id_fkey(full_name, avatar_url)').order('created_at', { ascending: false });
      if (tab !== 'all') query = query.eq('review_status', tab);
      const { data } = await query;
      return data ?? [];
    },
  });

  const approveCourse = useMutation({
    mutationFn: async (courseId: string) => {
      const { error } = await supabase.from('courses').update({ review_status: 'approved', is_published: true }).eq('id', courseId);
      if (error) throw error;
      await supabase.from('admin_activity_log').insert({ admin_id: user!.id, action: 'Approved course', target_type: 'course', target_id: courseId });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-courses'] }); toast.success('Course approved'); },
  });

  const rejectCourse = useMutation({
    mutationFn: async ({ courseId, reason }: { courseId: string; reason: string }) => {
      const { error } = await supabase.from('courses').update({ review_status: 'rejected', rejection_reason: reason, is_published: false }).eq('id', courseId);
      if (error) throw error;
      await supabase.from('admin_activity_log').insert({ admin_id: user!.id, action: 'Rejected course', target_type: 'course', target_id: courseId, details: { reason } as any });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      setRejectDialog({ open: false, courseId: '' });
      setRejectionReason('');
      toast.success('Course rejected');
    },
  });

  const bulkApprove = async () => {
    for (const id of selected) { await approveCourse.mutateAsync(id); }
    setSelected([]);
  };

  const bulkReject = async () => {
    for (const id of selected) { await rejectCourse.mutateAsync({ courseId: id, reason: 'Bulk rejected' }); }
    setSelected([]);
  };

  const toggleSelect = (id: string) => setSelected((p) => p.includes(id) ? p.filter((i) => i !== id) : [...p, id]);

  const statusBadge = (status: string) => {
    switch (status) {
      case 'approved': return <Badge variant="default">Approved</Badge>;
      case 'pending': return <Badge variant="secondary">Pending</Badge>;
      case 'rejected': return <Badge variant="destructive">Rejected</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-2xl font-bold">Course Approval</h2>
        {selected.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{selected.length} selected</span>
            <Button size="sm" variant="outline" className="text-primary gap-1" onClick={bulkApprove}><Check className="h-3.5 w-3.5" /> Approve</Button>
            <Button size="sm" variant="outline" className="text-destructive gap-1" onClick={bulkReject}><X className="h-3.5 w-3.5" /> Reject</Button>
          </div>
        )}
      </div>

      <Tabs value={tab} onValueChange={(v) => { setTab(v); setSelected([]); }}>
        <TabsList>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
          <TabsTrigger value="draft">Draft</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Instructor</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : courses?.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No courses found.</TableCell></TableRow>
              ) : (
                courses?.map((c: any) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Checkbox checked={selected.includes(c.id)} onCheckedChange={() => toggleSelect(c.id)} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {c.thumbnail_url ? (
                          <img src={c.thumbnail_url} alt="" className="w-12 h-8 rounded object-cover shrink-0" />
                        ) : (
                          <div className="w-12 h-8 rounded bg-muted shrink-0" />
                        )}
                        <div>
                          <p className="font-medium text-sm">{c.title}</p>
                          <p className="text-xs text-muted-foreground">{c.slug}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold shrink-0 overflow-hidden">
                          {c.user_profiles?.avatar_url ? (
                            <img src={c.user_profiles.avatar_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            c.user_profiles?.full_name?.[0]?.toUpperCase() || '?'
                          )}
                        </div>
                        <span className="text-sm">{c.user_profiles?.full_name || '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">৳{c.price ?? 0}</TableCell>
                    <TableCell>{statusBadge(c.review_status ?? 'draft')}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" title="View" onClick={() => window.open(`/courses/${c.slug}`, '_blank')}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Edit" onClick={() => window.open(`/instructor/courses/${c.id}`, '_blank')}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {c.review_status !== 'approved' && (
                          <Button variant="ghost" size="icon" className="text-primary" title="Approve" onClick={() => approveCourse.mutate(c.id)}>
                            <Check className="h-4 w-4" />
                          </Button>
                        )}
                        {c.review_status !== 'rejected' && (
                          <Button variant="ghost" size="icon" className="text-destructive" title="Reject" onClick={() => setRejectDialog({ open: true, courseId: c.id })}>
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={rejectDialog.open} onOpenChange={(o) => setRejectDialog({ ...rejectDialog, open: o })}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject Course</DialogTitle></DialogHeader>
          <Textarea placeholder="Rejection reason..." value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} rows={4} />
          <Button variant="destructive" onClick={() => rejectCourse.mutate({ courseId: rejectDialog.courseId, reason: rejectionReason })} disabled={!rejectionReason.trim()}>
            Confirm Rejection
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminCourses;
