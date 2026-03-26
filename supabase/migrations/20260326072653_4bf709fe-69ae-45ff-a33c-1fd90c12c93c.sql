ALTER TABLE public.course_sections
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS materials jsonb DEFAULT '[]'::jsonb;