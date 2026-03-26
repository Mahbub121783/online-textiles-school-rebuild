-- Add advanced metadata columns to ebooks
ALTER TABLE ebooks
  ADD COLUMN tags text[] DEFAULT '{}',
  ADD COLUMN sub_writers text[] DEFAULT '{}',
  ADD COLUMN age_restriction text DEFAULT 'none',
  ADD COLUMN meta_keywords text DEFAULT '',
  ADD COLUMN seo_keywords text DEFAULT '',
  ADD COLUMN gallery_urls text[] DEFAULT '{}',
  ADD COLUMN file_format text DEFAULT 'pdf',
  ADD COLUMN download_count integer DEFAULT 0,
  ADD COLUMN total_revenue numeric DEFAULT 0;

-- Create secure access tokens table for anti-piracy
CREATE TABLE ebook_access_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ebook_id uuid NOT NULL REFERENCES ebooks(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  token text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ebook_access_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own tokens" ON ebook_access_tokens
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins manage all tokens" ON ebook_access_tokens
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));