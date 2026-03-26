import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Award, Download, ExternalLink, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { useProfileCompleteness } from '@/hooks/useProfileCompleteness';
import { Progress } from '@/components/ui/progress';
import { useNavigate } from 'react-router-dom';

const CertificatesPage = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { percentage, isComplete, incomplete } = useProfileCompleteness(profile);

  const { data: certificates = [], isLoading } = useQuery({
    queryKey: ['my-certificates', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from('certificates')
        .select('*, courses(title, slug, thumbnail_url)')
        .eq('user_id', user!.id)
        .order('issued_at', { ascending: false });
      return data ?? [];
    },
  });

  if (isLoading) {
    return <div className="animate-pulse text-muted-foreground py-12 text-center">Loading certificates...</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="font-heading text-2xl font-bold">My Certificates</h2>

      {/* Profile completeness warning */}
      {!isComplete && (
        <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-heading font-bold text-sm text-amber-800 dark:text-amber-200">
                Profile {percentage}% Complete — Certificate downloads are locked
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                Complete your profile to unlock certificate downloads. Missing: {incomplete.map(f => f.label).join(', ')}
              </p>
              <Progress value={percentage} className="h-1.5 mt-3" />
              <Button
                size="sm"
                variant="outline"
                className="mt-3 border-amber-300 text-amber-800 dark:text-amber-200"
                onClick={() => navigate('/dashboard/settings')}
              >
                Complete Profile
              </Button>
            </div>
          </div>
        </div>
      )}

      {certificates.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Award className="h-16 w-16 mx-auto mb-4 text-muted" />
          <h3 className="font-heading font-bold text-lg mb-2">No certificates yet</h3>
          <p>Complete a course to earn your certificate.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {certificates.map((cert: any) => (
            <div key={cert.id} className="bg-card border rounded-xl overflow-hidden group hover:shadow-md transition-shadow">
              <div className="relative p-6 bg-gradient-to-br from-primary/5 to-accent/5">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-accent to-primary" />
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Award className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-heading font-bold text-sm line-clamp-2">{cert.courses?.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Certificate #{cert.certificate_number}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Issued: {format(new Date(cert.issued_at), 'dd MMM yyyy')}
                    </p>
                    {cert.score_percentage !== null && (
                      <p className="text-xs mt-1">
                        Score: <span className="font-medium text-primary">{cert.score_percentage}%</span>
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 mt-4">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1"
                    disabled={!isComplete}
                    title={!isComplete ? 'Complete your profile to download' : 'Download certificate'}
                  >
                    <Download className="h-3.5 w-3.5" /> {isComplete ? 'Download' : 'Locked'}
                  </Button>
                  <Button size="sm" variant="ghost" className="gap-1">
                    <ExternalLink className="h-3.5 w-3.5" /> Verify
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CertificatesPage;
