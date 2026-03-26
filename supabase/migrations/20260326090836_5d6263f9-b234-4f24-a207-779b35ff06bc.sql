
-- Create certificate_templates table
CREATE TABLE public.certificate_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  background_url text,
  fields_config jsonb NOT NULL DEFAULT '[
    {"key":"student_name","label":"Student Name","x":50,"y":45,"fontSize":28,"fontColor":"#1a1a1a","fontWeight":"bold","visible":true},
    {"key":"course_title","label":"Course Title","x":50,"y":55,"fontSize":20,"fontColor":"#333333","fontWeight":"semibold","visible":true},
    {"key":"certificate_number","label":"Certificate #","x":50,"y":85,"fontSize":12,"fontColor":"#666666","fontWeight":"normal","visible":true},
    {"key":"completion_date","label":"Completion Date","x":50,"y":75,"fontSize":14,"fontColor":"#444444","fontWeight":"normal","visible":true},
    {"key":"instructor_signature","label":"Instructor Signature","x":25,"y":90,"fontSize":14,"fontColor":"#333333","fontWeight":"normal","visible":true},
    {"key":"custom_text","label":"Custom Text","x":50,"y":30,"fontSize":24,"fontColor":"#1a1a1a","fontWeight":"bold","visible":true,"value":"Certificate of Completion"}
  ]'::jsonb,
  download_rule text NOT NULL DEFAULT 'course_complete',
  min_score_pct integer DEFAULT 60,
  custom_texts jsonb DEFAULT '[]'::jsonb,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.certificate_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins and instructors manage templates" ON public.certificate_templates
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'instructor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'instructor'::app_role));

CREATE POLICY "Anyone can view templates" ON public.certificate_templates
  FOR SELECT TO authenticated
  USING (true);

-- Add cert_template_id to courses
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS cert_template_id uuid REFERENCES public.certificate_templates(id);

-- Add columns to certificates
ALTER TABLE public.certificates 
  ADD COLUMN IF NOT EXISTS download_count integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS template_snapshot jsonb,
  ADD COLUMN IF NOT EXISTS downloaded_at timestamptz;

-- Allow updates on certificates for download tracking
CREATE POLICY "Users update own certificate downloads" ON public.certificates
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Also allow instructors to view certificates for their courses
CREATE POLICY "Instructors view course certificates" ON public.certificates
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM courses c WHERE c.id = certificates.course_id AND c.instructor_id = auth.uid()
  ));
