import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { Check, X, Eye, Pencil, PlusCircle, MoreHorizontal, UserPlus, Trash2, Search } from 'lucide-react';

const AdminCourses = () => {
  const [tab, setTab] = useState('all');
  const [rejectDialog, setRejectDialog] = useState<{ open: boolean; courseId: string }>({ open: false, courseId: '' });
  const [assignDialog, setAssignDialog] = useState<{ open: boolean; courseId: string }>({ open: false, courseId: '' });
  const [rejectionReason, setRejectionReason] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [instructorSearch, setInstructorSearch] = useState('');
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: courses, isLoading } = useQuery({
    queryKey: ['admin-courses', tab, search],
    queryFn: async () => {
      let query = supabase
        .from('courses')
        .select('*, user_profiles!courses_instructor_id_fkey(full_name, avatar_url)')
        .order('created_at', { ascending: false });
      if (tab !== 'all') query = query.eq('review_status', tab);
      if (search) query = query.ilike('title', `%${search}%`);
      const { data } = await query;
      return data ?? [];
    },
  });

  // Fetch instructors for assignment dialog
  const { data: instructors } = useQuery({
    queryKey: ['admin-instructors', instructorSearch],
    enabled: assignDialog.open,
    queryFn: async () => {
      const { data: roles } = await supabase
        .from('user_roles')
        .select('user_id')
        .in('role', ['instructor', 'admin', 'super_admin']);
      const ids = roles?.map((r) => r.user_id) ?? [];
      if (ids.length === 0) return [];
      let query = supabase.from('user_profiles').select('id, full_name, avatar_url').in('id', ids);
      if (instructorSearch) query = query.ilike('full_name', `%${instructorSearch}%`);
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

  const assignInstructor = useMutation({
    mutationFn: async ({ courseId, instructorId }: { courseId: string; instructorId: string }) => {
      const { error } = await supabase.from('courses').update({ instructor_id: instructorId }).eq('id', courseId);
      if (error) throw error;
      await supabase.from('admin_activity_log').insert({ admin_id: user!.id, action: 'Assigned instructor', target_type: 'course', target_id: courseId, details: { instructor_id: instructorId } as any });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      setAssignDialog({ open: false, courseId: '' });
      toast.success('Instructor assigned');
    },
  });

  const deleteCourse = useMutation({
    mutationFn: async (courseId: string) => {
      // Unpublish rather than hard delete (no DELETE policy)
      const { error } = await supabase.from('courses').update({ is_published: false, review_status: 'draft' }).eq('id', courseId);
      if (error) throw error;
      await supabase.from('admin_activity_log').insert({ admin_id: user!.id, action: 'Archived course', target_type: 'course', target_id: courseId });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-courses'] }); toast.success('Course archived'); },
  });

  const bulkApprove = async () => {
    for (const id of selected) await approveCourse.mutateAsync(id);
    setSelected([]);
  };

  const bulkReject = async () => {
    for (const id of selected) await rejectCourse.mutateAsync({ courseId: id, reason: 'Bulk rejected' });
    setSelected([]);
  };

  const toggleSelect = (id: string) => setSelected((p) => p.includes(id) ? p.filter((i) => i !== id) : [...p, id]);
  const toggleAll = () => {
    if (!courses) return;
    setSelected(selected.length === courses.length ? [] : courses.map((c: any) => c.id));
  };

  const statusBadge = (status: string) => {
    const map: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; label: string }> = {
      approved: { variant: 'default', label: 'Approved' },
      pending: { variant: 'secondary', label: 'Pending' },
      rejected: { variant: 'destructive', label: 'Rejected' },
      draft: { variant: 'outline', label: 'Draft' },
    };
    const m = map[status] ?? { variant: 'outline' as const, label: status };
    return <Badge variant={m.variant}>{m.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="font-heading text-2xl font-bold">Course Management</h2>
        <div className="flex items-center gap-2">
          {selected.length > 0 && (
            <>
              <span className="text-sm text-muted-foreground">{selected.length} selected</span>
              <Button size="sm" variant="outline" className="text-primary gap-1" onClick={bulkApprove}><Check className="h-3.5 w-3.5" /> Approve</Button>
              <Button size="sm" variant="outline" className="text-destructive gap-1" onClick={bulkReject}><X className="h-3.5 w-3.5" /> Reject</Button>
            </>
          )}
          <Button size="sm" className="bg-accent hover:bg-accent-hover text-accent-foreground gap-1.5" onClick={() => navigate('/admin/courses/new')}>
            <PlusCircle className="h-4 w-4" /> Create Course
          </Button>
        </div>
      </div>

      {/* Search + Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search courses..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9" />
        </div>
        <Tabs value={tab} onValueChange={(v) => { setTab(v); setSelected([]); }}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
            <TabsTrigger value="draft">Draft</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox checked={courses?.length ? selected.length === courses.length : false} onCheckedChange={toggleAll} />
                </TableHead>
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
                          <img src={c.thumbnail_url} alt="" className="w-14 h-10 rounded object-cover shrink-0" />
                        ) : (
                          <div className="w-14 h-10 rounded bg-muted shrink-0 flex items-center justify-center text-muted-foreground text-xs">No img</div>
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{c.title}</p>
                          <p className="text-xs text-muted-foreground truncate">{c.slug}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {c.user_profiles?.full_name ? (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold shrink-0 overflow-hidden">
                            {c.user_profiles.avatar_url ? (
                              <img src={c.user_profiles.avatar_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              c.user_profiles.full_name[0]?.toUpperCase()
                            )}
                          </div>
                          <span className="text-sm">{c.user_profiles.full_name}</span>
                        </div>
                      ) : (
                        <Button variant="ghost" size="sm" className="text-xs text-muted-foreground gap-1 h-7 px-2" onClick={() => setAssignDialog({ open: true, courseId: c.id })}>
                          <UserPlus className="h-3 w-3" /> Assign
                        </Button>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">৳{c.price ?? 0}</TableCell>
                    <TableCell>{statusBadge(c.review_status ?? 'draft')}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => window.open(`/courses/${c.slug}`, '_blank')}>
                            <Eye className="h-4 w-4 mr-2" /> View
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate(`/admin/courses/${c.id}`)}>
                            <Pencil className="h-4 w-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setAssignDialog({ open: true, courseId: c.id })}>
                            <UserPlus className="h-4 w-4 mr-2" /> Assign Instructor
                          </DropdownMenuItem>
                          {c.review_status !== 'approved' && (
                            <DropdownMenuItem onClick={() => approveCourse.mutate(c.id)}>
                              <Check className="h-4 w-4 mr-2 text-primary" /> Approve
                            </DropdownMenuItem>
                          )}
                          {c.review_status !== 'rejected' && (
                            <DropdownMenuItem onClick={() => setRejectDialog({ open: true, courseId: c.id })}>
                              <X className="h-4 w-4 mr-2 text-destructive" /> Reject
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem className="text-destructive" onClick={() => deleteCourse.mutate(c.id)}>
                            <Trash2 className="h-4 w-4 mr-2" /> Archive
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Reject Dialog */}
      <Dialog open={rejectDialog.open} onOpenChange={(o) => setRejectDialog({ ...rejectDialog, open: o })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Course</DialogTitle>
            <DialogDescription>Provide a reason for rejecting this course.</DialogDescription>
          </DialogHeader>
          <Textarea placeholder="Rejection reason..." value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} rows={4} />
          <Button variant="destructive" onClick={() => rejectCourse.mutate({ courseId: rejectDialog.courseId, reason: rejectionReason })} disabled={!rejectionReason.trim()}>
            Confirm Rejection
          </Button>
        </DialogContent>
      </Dialog>

      {/* Assign Instructor Dialog */}
      <Dialog open={assignDialog.open} onOpenChange={(o) => setAssignDialog({ ...assignDialog, open: o })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Instructor</DialogTitle>
            <DialogDescription>Select an instructor to manage this course.</DialogDescription>
          </DialogHeader>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search instructors..." value={instructorSearch} onChange={(e) => setInstructorSearch(e.target.value)} className="pl-9" />
          </div>
          <div className="max-h-60 overflow-y-auto space-y-1">
            {instructors?.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No instructors found.</p>
            ) : (
              instructors?.map((inst: any) => (
                <button
                  key={inst.id}
                  className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors text-left"
                  onClick={() => assignInstructor.mutate({ courseId: assignDialog.courseId, instructorId: inst.id })}
                >
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden">
                    {inst.avatar_url ? <img src={inst.avatar_url} alt="" className="w-full h-full object-cover" /> : inst.full_name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <span className="text-sm font-medium">{inst.full_name || 'Unknown'}</span>
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminCourses;
