
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS max_students integer DEFAULT NULL;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS is_public boolean DEFAULT true;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS content_drip_enabled boolean DEFAULT false;
