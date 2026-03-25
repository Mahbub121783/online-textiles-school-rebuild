import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, BookOpen, DollarSign, GraduationCap, Activity } from 'lucide-react';
import { format } from 'date-fns';

const AdminDashboard = () => {
  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [usersRes, coursesRes, enrollmentsRes, ordersRes] = await Promise.all([
        supabase.from('user_profiles').select('id', { count: 'exact', head: true }),
        supabase.from('courses').select('id', { count: 'exact', head: true }).eq('is_published', true),
        supabase.from('enrollments').select('id', { count: 'exact', head: true }),
        supabase.from('orders').select('total').eq('status', 'completed'),
      ]);
      const totalRevenue = ordersRes.data?.reduce((sum, o) => sum + Number(o.total), 0) ?? 0;
      return {
        totalUsers: usersRes.count ?? 0,
        activeCourses: coursesRes.count ?? 0,
        totalEnrollments: enrollmentsRes.count ?? 0,
        totalRevenue,
      };
    },
  });

  const { data: recentActivity } = useQuery({
    queryKey: ['admin-recent-activity'],
    queryFn: async () => {
      const { data } = await supabase
        .from('admin_activity_log' as any)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);
      return data ?? [];
    },
  });

  const { data: recentEnrollments } = useQuery({
    queryKey: ['admin-recent-enrollments'],
    queryFn: async () => {
      const { data } = await supabase
        .from('enrollments')
        .select('*, user_profiles!enrollments_user_id_fkey(full_name), courses!enrollments_course_id_fkey(title)')
        .order('enrolled_at', { ascending: false })
        .limit(8);
      return data ?? [];
    },
  });

  const statCards = [
    { label: 'Total Users', value: stats?.totalUsers ?? 0, icon: Users, color: 'text-primary' },
    { label: 'Active Courses', value: stats?.activeCourses ?? 0, icon: BookOpen, color: 'text-accent' },
    { label: 'Enrollments', value: stats?.totalEnrollments ?? 0, icon: GraduationCap, color: 'text-primary' },
    { label: 'Total Revenue', value: `৳${(stats?.totalRevenue ?? 0).toLocaleString()}`, icon: DollarSign, color: 'text-accent' },
  ];

  return (
    <div className="space-y-6">
      <h2 className="font-heading text-2xl font-bold">Dashboard Overview</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                  <p className="text-2xl font-bold font-heading">{s.value}</p>
                </div>
                <s.icon className={`h-8 w-8 ${s.color} opacity-80`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-lg">Recent Enrollments</CardTitle>
          </CardHeader>
          <CardContent>
            {recentEnrollments?.length === 0 ? (
              <p className="text-sm text-muted-foreground">No enrollments yet.</p>
            ) : (
              <div className="space-y-3">
                {recentEnrollments?.map((e: any) => (
                  <div key={e.id} className="flex items-center justify-between text-sm border-b pb-2 last:border-0">
                    <div>
                      <p className="font-medium">{e.user_profiles?.full_name || 'Unknown'}</p>
                      <p className="text-muted-foreground text-xs">{e.courses?.title}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {e.enrolled_at ? format(new Date(e.enrolled_at), 'MMM d') : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-lg flex items-center gap-2">
              <Activity className="h-4 w-4" /> Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(!recentActivity || recentActivity.length === 0) ? (
              <p className="text-sm text-muted-foreground">No admin activity yet.</p>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((a: any) => (
                  <div key={a.id} className="flex items-center justify-between text-sm border-b pb-2 last:border-0">
                    <div>
                      <p className="font-medium">{a.action}</p>
                      <p className="text-muted-foreground text-xs">{a.target_type} · {a.target_id?.slice(0, 8)}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {a.created_at ? format(new Date(a.created_at), 'MMM d, HH:mm') : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
