-- Fix super_admin access for the full course management flow
-- Super admins must be able to manage curriculum, quizzes, assignments, and grading.

-- assignment_submissions: replace overly restrictive ALL policy
DROP POLICY IF EXISTS "Users manage own submissions" ON public.assignment_submissions;

CREATE POLICY "Users insert own submissions"
ON public.assignment_submissions
FOR INSERT
TO public
WITH CHECK (
  auth.uid() = user_id
);

CREATE POLICY "Users view accessible submissions"
ON public.assignment_submissions
FOR SELECT
TO public
USING (
  auth.uid() = user_id
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
  OR EXISTS (
    SELECT 1
    FROM public.assignments a
    JOIN public.courses c ON c.id = a.course_id
    WHERE a.id = assignment_submissions.assignment_id
      AND c.instructor_id = auth.uid()
  )
);

CREATE POLICY "Users update accessible submissions"
ON public.assignment_submissions
FOR UPDATE
TO public
USING (
  auth.uid() = user_id
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
  OR EXISTS (
    SELECT 1
    FROM public.assignments a
    JOIN public.courses c ON c.id = a.course_id
    WHERE a.id = assignment_submissions.assignment_id
      AND c.instructor_id = auth.uid()
  )
)
WITH CHECK (
  auth.uid() = user_id
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
  OR EXISTS (
    SELECT 1
    FROM public.assignments a
    JOIN public.courses c ON c.id = a.course_id
    WHERE a.id = assignment_submissions.assignment_id
      AND c.instructor_id = auth.uid()
  )
);

-- assignments
DROP POLICY IF EXISTS "Anyone can view published assignments" ON public.assignments;
CREATE POLICY "Anyone can view published assignments"
ON public.assignments
FOR SELECT
TO public
USING (
  is_published = true
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
  OR public.has_role(auth.uid(), 'instructor'::public.app_role)
);

DROP POLICY IF EXISTS "Instructors manage assignments" ON public.assignments;
CREATE POLICY "Instructors manage assignments"
ON public.assignments
FOR ALL
TO public
USING (
  EXISTS (
    SELECT 1
    FROM public.courses c
    WHERE c.id = assignments.course_id
      AND c.instructor_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.courses c
    WHERE c.id = assignments.course_id
      AND c.instructor_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
);

-- course_sections
DROP POLICY IF EXISTS "Instructors can manage sections" ON public.course_sections;
CREATE POLICY "Instructors can manage sections"
ON public.course_sections
FOR ALL
TO public
USING (
  EXISTS (
    SELECT 1
    FROM public.courses c
    WHERE c.id = course_sections.course_id
      AND c.instructor_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.courses c
    WHERE c.id = course_sections.course_id
      AND c.instructor_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
);

-- lessons
DROP POLICY IF EXISTS "Instructors can manage lessons" ON public.lessons;
CREATE POLICY "Instructors can manage lessons"
ON public.lessons
FOR ALL
TO public
USING (
  EXISTS (
    SELECT 1
    FROM public.course_sections cs
    JOIN public.courses c ON c.id = cs.course_id
    WHERE cs.id = lessons.section_id
      AND c.instructor_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.course_sections cs
    JOIN public.courses c ON c.id = cs.course_id
    WHERE cs.id = lessons.section_id
      AND c.instructor_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
);

-- quizzes
DROP POLICY IF EXISTS "Anyone can view published quizzes" ON public.quizzes;
CREATE POLICY "Anyone can view published quizzes"
ON public.quizzes
FOR SELECT
TO public
USING (
  is_published = true
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
  OR public.has_role(auth.uid(), 'instructor'::public.app_role)
);

DROP POLICY IF EXISTS "Instructors manage quizzes" ON public.quizzes;
CREATE POLICY "Instructors manage quizzes"
ON public.quizzes
FOR ALL
TO public
USING (
  EXISTS (
    SELECT 1
    FROM public.courses c
    WHERE c.id = quizzes.course_id
      AND c.instructor_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.courses c
    WHERE c.id = quizzes.course_id
      AND c.instructor_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
);

-- quiz_questions
DROP POLICY IF EXISTS "Instructors manage questions" ON public.quiz_questions;
CREATE POLICY "Instructors manage questions"
ON public.quiz_questions
FOR ALL
TO public
USING (
  EXISTS (
    SELECT 1
    FROM public.quizzes q
    JOIN public.courses c ON c.id = q.course_id
    WHERE q.id = quiz_questions.quiz_id
      AND c.instructor_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.quizzes q
    JOIN public.courses c ON c.id = q.course_id
    WHERE q.id = quiz_questions.quiz_id
      AND c.instructor_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
);