
-- Wallet DB functions for atomic credit/debit
CREATE OR REPLACE FUNCTION public.credit_wallet(
  _user_id uuid,
  _amount numeric,
  _description text DEFAULT NULL,
  _reference_id text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _wallet_id uuid;
BEGIN
  SELECT id INTO _wallet_id FROM wallets WHERE user_id = _user_id;
  IF _wallet_id IS NULL THEN
    RAISE EXCEPTION 'Wallet not found for user %', _user_id;
  END IF;
  
  UPDATE wallets SET balance = balance + _amount, updated_at = now() WHERE id = _wallet_id;
  INSERT INTO wallet_transactions (wallet_id, amount, type, description, reference_id)
  VALUES (_wallet_id, _amount, 'credit', _description, _reference_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.debit_wallet(
  _user_id uuid,
  _amount numeric,
  _description text DEFAULT NULL,
  _reference_id text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _wallet_id uuid;
  _balance numeric;
BEGIN
  SELECT id, balance INTO _wallet_id, _balance FROM wallets WHERE user_id = _user_id;
  IF _wallet_id IS NULL THEN
    RAISE EXCEPTION 'Wallet not found for user %', _user_id;
  END IF;
  IF _balance < _amount THEN
    RAISE EXCEPTION 'Insufficient wallet balance';
  END IF;
  
  UPDATE wallets SET balance = balance - _amount, updated_at = now() WHERE id = _wallet_id;
  INSERT INTO wallet_transactions (wallet_id, amount, type, description, reference_id)
  VALUES (_wallet_id, _amount, 'debit', _description, _reference_id);
END;
$$;

-- Admin RLS: allow admins/super_admins to view all wallets and transactions
CREATE POLICY "Admins view all wallets"
ON public.wallets FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Admins view all wallet transactions"
ON public.wallet_transactions FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

-- CMS: Pages table
CREATE TABLE public.pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  content jsonb DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'draft',
  template text DEFAULT 'default',
  meta_title text,
  meta_description text,
  featured_image_url text,
  author_id uuid REFERENCES auth.users(id),
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published pages" ON public.pages
FOR SELECT USING (status = 'published' OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Admins manage pages" ON public.pages
FOR ALL USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

-- CMS: Posts/Blog table
CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  content jsonb DEFAULT '[]'::jsonb,
  excerpt text,
  featured_image_url text,
  category text,
  tags text[] DEFAULT '{}',
  status text NOT NULL DEFAULT 'draft',
  author_id uuid REFERENCES auth.users(id),
  published_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view published posts" ON public.posts
FOR SELECT USING (status = 'published' OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Admins manage posts" ON public.posts
FOR ALL USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'content_writer'::app_role));

-- CMS: Menus table
CREATE TABLE public.menus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  location text NOT NULL DEFAULT 'header',
  items jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view menus" ON public.menus
FOR SELECT USING (true);

CREATE POLICY "Admins manage menus" ON public.menus
FOR ALL USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

-- CMS: Media Library table
CREATE TABLE public.media_library (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_url text NOT NULL,
  file_name text NOT NULL,
  file_type text,
  file_size bigint,
  alt_text text,
  uploaded_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.media_library ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view media" ON public.media_library
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins manage media" ON public.media_library
FOR ALL USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'content_writer'::app_role) OR has_role(auth.uid(), 'instructor'::app_role));

-- Storage bucket for media
INSERT INTO storage.buckets (id, name, public) VALUES ('media', 'media', true);

-- Storage RLS policies for media bucket
CREATE POLICY "Anyone can view media files" ON storage.objects
FOR SELECT USING (bucket_id = 'media');

CREATE POLICY "Authenticated users can upload media" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'media');

CREATE POLICY "Admins can delete media" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'media' AND (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role)));

-- Triggers for updated_at
CREATE TRIGGER handle_pages_updated_at BEFORE UPDATE ON public.pages
FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

CREATE TRIGGER handle_posts_updated_at BEFORE UPDATE ON public.posts
FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

CREATE TRIGGER handle_menus_updated_at BEFORE UPDATE ON public.menus
FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
