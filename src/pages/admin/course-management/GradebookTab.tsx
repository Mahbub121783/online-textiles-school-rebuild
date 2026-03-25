import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search, CheckCircle2, XCircle } from 'lucide-react';

const GradebookTab = () => {
  const [courseFilter, setCourseFilter] = useState('all');
  const [search, setSearch] = useState('');

  const { data: courses = [] } = useQuery({
    queryKey: ['gradebook-courses'],
    queryFn: async () => {
      const { data } = await supabase.from('courses').select('id, title').order('title');
      return data ?? [];
    },
  });

  const { data: enrollments = [], isLoading } = useQuery({
    queryKey: ['gradebook-enrollments', courseFilter, search],
    queryFn: async () => {
      let q = supabase.from('enrollments').select('*, user_profiles!enrollments_user_id_fkey(full_name, avatar_url), courses!enrollments_course_id_fkey(title)').order('enrolled_at', { ascending: false });
      if (courseFilter !== 'all') q = q.eq('course_id', courseFilter);
      const { data } = await q;
      let results = data ?? [];
      if (search) results = results.filter((e: any) => e.user_profiles?.full_name?.toLowerCase().includes(search.toLowerCase()));
      return results;
    },
  });

  const { data: quizAttempts = [] } = useQuery({
    queryKey: ['gradebook-quiz-attempts', courseFilter],
    queryFn: async () => {
      let q = supabase.from('quiz_attempts').select('*, quizzes!quiz_attempts_quiz_id_fkey(course_id, title)');
      if (courseFilter !== 'all') q = q.eq('quizzes.course_id', courseFilter);
      const { data } = await q;
      return data ?? [];
    },
  });

  const { data: submissions = [] } = useQuery({
    queryKey: ['gradebook-submissions', courseFilter],
    queryFn: async () => {
      let q = supabase.from('assignment_submissions').select('*, assignments!assignment_submissions_assignment_id_fkey(course_id, title)');
      if (courseFilter !== 'all') q = q.eq('assignments.course_id', courseFilter);
      const { data } = await q;
      return data ?? [];
    },
  });

  const getStudentQuizAvg = (userId: string, courseId: string) => {
    const attempts = quizAttempts.filter((a: any) => a.user_id === userId && a.quizzes?.course_id === courseId);
    if (attempts.length === 0) return null;
    const avg = attempts.reduce((s: number, a: any) => s + (a.percentage || 0), 0) / attempts.length;
    return Math.round(avg);
  };

  const getStudentAssignmentAvg = (userId: string, courseId: string) => {
    const subs = submissions.filter((s: any) => s.user_id === userId && s.assignments?.course_id === courseId && s.score != null);
    if (subs.length === 0) return null;
    const avg = subs.reduce((s: number, a: any) => s + (a.score || 0), 0) / subs.length;
    return Math.round(avg);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search students..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
        </div>
        <Select value={courseFilter} onValueChange={setCourseFilter}>
          <SelectTrigger className="w-48 h-9"><SelectValue placeholder="All Courses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Courses</SelectItem>
            {courses.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Quiz Avg</TableHead>
                <TableHead>Assignment Avg</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : enrollments.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No enrollments found.</TableCell></TableRow>
              ) : enrollments.map((e: any) => {
                const quizAvg = getStudentQuizAvg(e.user_id, e.course_id);
                const assignAvg = getStudentAssignmentAvg(e.user_id, e.course_id);
                return (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium text-sm">{e.user_profiles?.full_name || 'Unknown'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground truncate max-w-[180px]">{e.courses?.title || '—'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div className="h-full bg-primary rounded-full" style={{ width: `${e.progress_pct || 0}%` }} />
                        </div>
                        <span className="text-xs">{e.progress_pct || 0}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{quizAvg !== null ? `${quizAvg}%` : '—'}</TableCell>
                    <TableCell className="text-sm">{assignAvg !== null ? `${assignAvg}` : '—'}</TableCell>
                    <TableCell>
                      {e.completed_at ? (
                        <Badge variant="default" className="gap-1 text-xs"><CheckCircle2 className="h-3 w-3" /> Completed</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs">In Progress</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default GradebookTab;
