import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { GraduationCap } from 'lucide-react';
import { format } from 'date-fns';

const InstructorStudents = () => {
  const { user } = useAuth();

  const { data: courses = [] } = useQuery({
    queryKey: ['instructor-courses-list', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from('courses').select('id, title').eq('instructor_id', user!.id);
      return data ?? [];
    },
  });

  const courseIds = courses.map((c: any) => c.id);

  const { data: enrollments = [], isLoading } = useQuery({
    queryKey: ['instructor-students', courseIds],
    enabled: courseIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from('enrollments')
        .select('*, user_profiles(full_name, roll_id, email:phone, avatar_url), courses(title)')
        .in('course_id', courseIds)
        .order('enrolled_at', { ascending: false });
      return data ?? [];
    },
  });

  if (isLoading) return <div className="animate-pulse py-12 text-center text-muted-foreground">Loading students...</div>;

  return (
    <div className="space-y-6">
      <h2 className="font-heading text-2xl font-bold">Students</h2>
      <p className="text-muted-foreground">All students enrolled in your courses.</p>

      {enrollments.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <GraduationCap className="h-16 w-16 mx-auto mb-4 text-muted" />
          <p>No students enrolled yet.</p>
        </div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Course</TableHead>
                <TableHead className="hidden md:table-cell">Enrolled</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead className="hidden sm:table-cell">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {enrollments.map((e: any) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-bold">
                        {e.user_profiles?.full_name?.[0]?.toUpperCase() || '?'}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{e.user_profiles?.full_name || 'Student'}</p>
                        <p className="text-xs text-muted-foreground">{e.user_profiles?.roll_id}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{e.courses?.title}</TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                    {format(new Date(e.enrolled_at), 'dd MMM yyyy')}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${e.progress_pct || 0}%` }} />
                      </div>
                      <span className="text-xs font-medium">{e.progress_pct || 0}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge variant={e.completed_at ? 'default' : 'secondary'}>
                      {e.completed_at ? 'Completed' : 'In Progress'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default InstructorStudents;
