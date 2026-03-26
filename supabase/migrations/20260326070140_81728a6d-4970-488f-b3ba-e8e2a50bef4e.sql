-- Make section_id nullable so lessons can exist independently
ALTER TABLE public.lessons ALTER COLUMN section_id DROP NOT NULL;

-- Add new fields for lesson library
ALTER TABLE public.lessons
  ADD COLUMN IF NOT EXISTS live_class_url text,
  ADD COLUMN IF NOT EXISTS live_class_platform text DEFAULT 'zoom',
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS scheduled_unlock_at timestamptz,
  ADD COLUMN IF NOT EXISTS resources jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

-- Update RLS to support independent lessons (section_id IS NULL)
DROP POLICY IF EXISTS "Instructors can manage lessons" ON public.lessons;
CREATE POLICY "Instructors can manage lessons" ON public.lessons
  FOR ALL USING (
    (section_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM course_sections cs JOIN courses c ON c.id = cs.course_id
      WHERE cs.id = lessons.section_id AND c.instructor_id = auth.uid()
    ))
    OR has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'super_admin')
    OR has_role(auth.uid(), 'instructor')
  )
  WITH CHECK (
    (section_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM course_sections cs JOIN courses c ON c.id = cs.course_id
      WHERE cs.id = lessons.section_id AND c.instructor_id = auth.uid()
    ))
    OR has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'super_admin')
    OR has_role(auth.uid(), 'instructor')
  );

-- Also update lesson_materials RLS to support lessons without section_id
DROP POLICY IF EXISTS "Admins and instructors manage lesson materials" ON public.lesson_materials;
CREATE POLICY "Admins and instructors manage lesson materials" ON public.lesson_materials
  FOR ALL USING (
    has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'super_admin')
    OR has_role(auth.uid(), 'instructor')
    OR (EXISTS (
      SELECT 1 FROM lessons l
      LEFT JOIN course_sections cs ON cs.id = l.section_id
      LEFT JOIN courses c ON c.id = cs.course_id
      WHERE l.id = lesson_materials.lesson_id AND (c.instructor_id = auth.uid() OR l.section_id IS NULL)
    ))
  )
  WITH CHECK (
    has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'super_admin')
    OR has_role(auth.uid(), 'instructor')
    OR (EXISTS (
      SELECT 1 FROM lessons l
      LEFT JOIN course_sections cs ON cs.id = l.section_id
      LEFT JOIN courses c ON c.id = cs.course_id
      WHERE l.id = lesson_materials.lesson_id AND (c.instructor_id = auth.uid() OR l.section_id IS NULL)
    ))
  );