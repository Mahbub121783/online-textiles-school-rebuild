import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Award } from 'lucide-react';
import { format } from 'date-fns';

const InstructorCertificates = () => {
  const { user } = useAuth();

  const { data: certificates = [], isLoading } = useQuery({
    queryKey: ['instructor-certificates', user?.id],
    enabled: !!user,
    queryFn: async () => {
      // Get instructor's courses
      const { data: courses } = await supabase.from('courses').select('id, title').eq('instructor_id', user!.id);
      if (!courses?.length) return [];
      const courseIds = courses.map(c => c.id);
      const { data } = await supabase
        .from('certificates')
        .select('*, user_profiles!certificates_user_id_fkey(full_name)')
        .in('course_id', courseIds)
        .order('issued_at', { ascending: false });
      
      const courseMap = new Map(courses.map(c => [c.id, c.title]));
      return (data ?? []).map((cert: any) => ({ ...cert, course_title: courseMap.get(cert.course_id) }));
    },
  });

  if (isLoading) {
    return <div className="space-y-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="font-heading text-2xl font-bold">Certificates Issued</h2>

      {certificates.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Award className="h-16 w-16 mx-auto mb-4 text-muted" />
          <h3 className="font-heading font-bold text-lg mb-2">No certificates yet</h3>
          <p>Certificates will appear here when students complete your courses.</p>
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50 border-b">
                <th className="text-left p-3 font-medium">Certificate #</th>
                <th className="text-left p-3 font-medium">Student</th>
                <th className="text-left p-3 font-medium">Course</th>
                <th className="text-center p-3 font-medium">Score</th>
                <th className="text-right p-3 font-medium">Issued</th>
              </tr>
            </thead>
            <tbody>
              {certificates.map((cert: any) => (
                <tr key={cert.id} className="border-b hover:bg-muted/20">
                  <td className="p-3 font-mono text-xs">{cert.certificate_number}</td>
                  <td className="p-3">{cert.user_profiles?.full_name || 'Student'}</td>
                  <td className="p-3 text-muted-foreground">{cert.course_title || '—'}</td>
                  <td className="p-3 text-center">
                    {cert.score_percentage ? (
                      <Badge variant={Number(cert.score_percentage) >= 80 ? 'default' : 'secondary'}>{cert.score_percentage}%</Badge>
                    ) : '—'}
                  </td>
                  <td className="p-3 text-right text-muted-foreground text-xs">
                    {cert.issued_at ? format(new Date(cert.issued_at), 'MMM dd, yyyy') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default InstructorCertificates;
