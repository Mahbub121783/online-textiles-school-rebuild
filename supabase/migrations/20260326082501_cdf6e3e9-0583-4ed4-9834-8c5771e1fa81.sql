
ALTER TABLE public.user_profiles 
  ADD COLUMN IF NOT EXISTS professional_role text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS company_name text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS business_type text DEFAULT NULL;
