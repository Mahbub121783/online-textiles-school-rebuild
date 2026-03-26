-- Create cloudinary_accounts table
CREATE TABLE cloudinary_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nickname text NOT NULL,
  cloud_name text NOT NULL,
  api_key text NOT NULL DEFAULT '',
  api_secret text NOT NULL DEFAULT '',
  upload_preset text NOT NULL,
  is_primary boolean DEFAULT false,
  status text DEFAULT 'active',
  usage_pct numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE cloudinary_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage cloudinary accounts" ON cloudinary_accounts FOR ALL TO public
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin'))
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Authenticated read cloudinary accounts" ON cloudinary_accounts FOR SELECT TO authenticated
  USING (true);

-- Create media_references table
CREATE TABLE media_references (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid,
  owner_type text NOT NULL DEFAULT 'general',
  storage_source text NOT NULL DEFAULT 'supabase',
  cloudinary_account_id uuid REFERENCES cloudinary_accounts(id) ON DELETE SET NULL,
  public_id text,
  fallback_url text,
  url text NOT NULL,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE media_references ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage media refs" ON media_references FOR ALL TO public
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin'))
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Authenticated read media refs" ON media_references FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Users insert own media refs" ON media_references FOR INSERT TO authenticated
  WITH CHECK (true);