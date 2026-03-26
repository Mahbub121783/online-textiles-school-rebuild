import { useQuery, useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Award, Download, ExternalLink, AlertCircle, Lock, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { useProfileCompleteness } from '@/hooks/useProfileCompleteness';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { downloadCertificatePDF, type CertificateField, type CertificateData } from '@/lib/certificateRenderer';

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
        .select('*, courses(title, slug, thumbnail_url, cert_template_id)')
        .eq('user_id', user!.id)
        .order('issued_at', { ascending: false });
      return data ?? [];
    },
  });

  // Fetch templates for assigned courses
  const templateIds = [...new Set(certificates.map((c: any) => c.courses?.cert_template_id).filter(Boolean))];
  const { data: templates = [] } = useQuery({
    queryKey: ['cert-templates-for-student', templateIds],
    enabled: templateIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase.from('certificate_templates').select('*').in('id', templateIds);
      return data ?? [];
    },
  });

  // Fetch enrollment status for eligibility
  const { data: enrollments = [] } = useQuery({
    queryKey: ['my-enrollments-cert', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from('enrollments').select('course_id, completed_at, progress_pct').eq('user_id', user!.id);
      return data ?? [];
    },
  });

  const downloadMutation = useMutation({
    mutationFn: async (cert: any) => {
      const template = templates.find((t: any) => t.id === cert.courses?.cert_template_id) || cert.template_snapshot;
      const fieldsConfig: CertificateField[] = template?.fields_config || [];
      const data: CertificateData = {
        student_name: profile?.full_name || 'Student',
        course_title: cert.courses?.title || 'Course',
        certificate_number: cert.certificate_number,
        completion_date: cert.issued_at ? format(new Date(cert.issued_at), 'MMMM dd, yyyy') : '',
        instructor_signature: '',
      };
      await downloadCertificatePDF(template?.background_url || null, fieldsConfig, data, `certificate-${cert.certificate_number}.pdf`);
      // Increment download count
      await supabase.from('certificates').update({
        download_count: (cert.download_count || 0) + 1,
        downloaded_at: new Date().toISOString(),
      } as any).eq('id', cert.id);
    },
    onSuccess: () => toast.success('Certificate downloaded!'),
    onError: (e: any) => toast.error(e.message || 'Download failed'),
  });

  const getEligibility = (cert: any) => {
    if (!isComplete) return { eligible: false, reason: 'Complete your profile (100%) to download' };
    const template = templates.find((t: any) => t.id === cert.courses?.cert_template_id);
    if (!template) return { eligible: true, reason: '' }; // No template = allow
    const enrollment = enrollments.find((e: any) => e.course_id === cert.course_id);

    if (template.download_rule === 'course_complete') {
      if (!enrollment?.completed_at) return { eligible: false, reason: 'Complete the course first' };
    } else if (template.download_rule === 'gradebook_pass') {
      const score = cert.score_percentage || 0;
      if (score < (template.min_score_pct || 60)) return { eligible: false, reason: `Score must be ≥ ${template.min_score_pct}%` };
    }
    return { eligible: true, reason: '' };
  };

  if (isLoading) {
    return <div className="animate-pulse text-muted-foreground py-12 text-center">Loading certificates...</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="font-heading text-2xl font-bold">My Certificates</h2>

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
              <Button size="sm" variant="outline" className="mt-3 border-amber-300 text-amber-800 dark:text-amber-200" onClick={() => navigate('/dashboard/settings')}>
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
          {certificates.map((cert: any) => {
            const { eligible, reason } = getEligibility(cert);
            return (
              <div key={cert.id} className="bg-card border rounded-xl overflow-hidden group hover:shadow-md transition-shadow">
                <div className="relative p-6 bg-gradient-to-br from-primary/5 to-accent/5">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-accent to-primary" />
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Award className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-heading font-bold text-sm line-clamp-2">{cert.courses?.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1">Certificate #{cert.certificate_number}</p>
                      <p className="text-xs text-muted-foreground">Issued: {format(new Date(cert.issued_at), 'dd MMM yyyy')}</p>
                      {cert.score_percentage !== null && (
                        <p className="text-xs mt-1">Score: <span className="font-medium text-primary">{cert.score_percentage}%</span></p>
                      )}
                      {cert.download_count > 0 && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">Downloaded {cert.download_count} time{cert.download_count !== 1 ? 's' : ''}</p>
                      )}
                    </div>
                  </div>

                  {!eligible && (
                    <div className="flex items-center gap-1.5 mt-3 text-xs text-amber-600 dark:text-amber-400">
                      <Lock className="h-3 w-3" /> {reason}
                    </div>
                  )}

                  <div className="flex gap-2 mt-4">
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1"
                      disabled={!eligible || downloadMutation.isPending}
                      onClick={() => downloadMutation.mutate(cert)}
                      title={!eligible ? reason : 'Download certificate as PDF'}
                    >
                      {eligible ? <><Download className="h-3.5 w-3.5" /> Download PDF</> : <><Lock className="h-3.5 w-3.5" /> Locked</>}
                    </Button>
                    <Button size="sm" variant="ghost" className="gap-1">
                      <ExternalLink className="h-3.5 w-3.5" /> Verify
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CertificatesPage;
