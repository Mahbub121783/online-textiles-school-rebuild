
-- Create discussions table for Q&A system
CREATE TABLE public.discussions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL,
  lesson_id uuid,
  user_id uuid NOT NULL,
  parent_id uuid REFERENCES public.discussions(id) ON DELETE CASCADE,
  content text NOT NULL,
  is_answered boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.discussions ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_discussions_course_lesson ON public.discussions (course_id, lesson_id, created_at DESC);
CREATE INDEX idx_discussions_parent ON public.discussions (parent_id);

-- Anyone enrolled or instructor/admin can view discussions
CREATE POLICY "Users view course discussions" ON public.discussions
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = discussions.course_id AND e.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM courses c WHERE c.id = discussions.course_id AND c.instructor_id = auth.uid())
    OR has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'super_admin')
  );

-- Enrolled students and instructors can insert
CREATE POLICY "Users insert discussions" ON public.discussions
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (
      EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = discussions.course_id AND e.user_id = auth.uid())
      OR EXISTS (SELECT 1 FROM courses c WHERE c.id = discussions.course_id AND c.instructor_id = auth.uid())
      OR has_role(auth.uid(), 'admin')
      OR has_role(auth.uid(), 'super_admin')
    )
  );

-- Users can update own discussions, instructors can mark as answered
CREATE POLICY "Users update discussions" ON public.discussions
  FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM courses c WHERE c.id = discussions.course_id AND c.instructor_id = auth.uid())
    OR has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'super_admin')
  );

-- Admins and instructors can delete
CREATE POLICY "Admins delete discussions" ON public.discussions
  FOR DELETE TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM courses c WHERE c.id = discussions.course_id AND c.instructor_id = auth.uid())
    OR has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'super_admin')
  );
