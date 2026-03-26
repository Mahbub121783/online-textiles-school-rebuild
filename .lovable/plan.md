

## Plan: Decouple Quiz/Assignment from Courses, Add Lesson-Level Linking, and Advanced Gradebook

### Overview
Three major changes: (1) make quizzes and assignments independent of courses, (2) allow linking them to lessons via a picker UI, and (3) build an advanced gradebook with weighted scoring and manual overrides.

### 1. Database Migration — Make `course_id` Nullable

Both `quizzes.course_id` and `assignments.course_id` are currently `NOT NULL` with a foreign key to `courses`. We need to make them nullable so quizzes/assignments can exist independently.

Additionally, create a new `lesson_materials` junction table to link quizzes/assignments to lessons, and a `gradebook_manual_marks` table for instructor manual entries.

```sql
-- Make course_id nullable
ALTER TABLE public.quizzes ALTER COLUMN course_id DROP NOT NULL;
ALTER TABLE public.assignments ALTER COLUMN course_id DROP NOT NULL;

-- Junction table: link quizzes/assignments to lessons
CREATE TABLE public.lesson_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  material_type text NOT NULL CHECK (material_type IN ('quiz', 'assignment')),
  material_id uuid NOT NULL,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(lesson_id, material_type, material_id)
);
ALTER TABLE public.lesson_materials ENABLE ROW LEVEL SECURITY;
-- RLS: viewable by all, manageable by instructors/admins

-- Manual marks table for gradebook
CREATE TABLE public.gradebook_manual_marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Participation',
  score numeric NOT NULL DEFAULT 0,
  max_score numeric NOT NULL DEFAULT 100,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_by uuid,
  UNIQUE(user_id, course_id, label)
);
ALTER TABLE public.gradebook_manual_marks ENABLE ROW LEVEL SECURITY;
-- RLS: admins/instructors can manage, students can view own
```

### 2. Quiz Builder & Dashboard — Remove Mandatory Course Selection

**Files: `QuizBuilder.tsx`, `QuizDashboard.tsx`**

- Change the course select from required to optional (add an "Independent / No Course" option)
- Update validation: `if (!quiz.title.trim()) throw new Error('Title required')` — remove the `!quiz.course_id` check
- In QuizDashboard, show "Independent" badge when `course_id` is null
- Update RLS policy for quizzes to allow creating quizzes without a course_id (admin/instructor only)

### 3. Assignment Tab — Remove Mandatory Course Selection

**File: `AssignmentTab.tsx`**

- Same pattern: add "Independent" option to course select, remove the `!form.course_id` validation requirement
- Show "Independent" badge in the table when no course is linked

### 4. Lesson Maker — Add "Attach Quiz" and "Attach Assignment" Buttons

**File: `LessonMakerTab.tsx`**

- Add two new buttons in each lesson row or in the lesson edit dialog: "Add Quiz" and "Add Assignment"
- Each opens a **picker modal** with:
  - A search bar filtering existing quizzes/assignments by title
  - A scrollable list showing title + status
  - Click to link (insert into `lesson_materials`)
- Show currently linked materials as badges/chips in the lesson row with remove capability
- Query `lesson_materials` joined with `quizzes`/`assignments` to display linked items

### 5. Advanced Gradebook

**File: `GradebookTab.tsx` — major rewrite**

Current state: simple table showing quiz avg and assignment avg per enrollment. New design:

- **Per-student expandable row** showing:
  - All linked quiz scores (quiz title, score, percentage)
  - All linked assignment scores (title, score/max)
  - Manual marks section
  - Weighted total normalized to 100

- **Automated weighting logic:**
  - Fetch all quizzes and assignments linked to the course (via `course_id` or via `lesson_materials → lessons → course_sections → course`)
  - Calculate: `Quiz Weight (40%) + Assignment Weight (40%) + Manual Marks (20%)` (configurable)
  - Normalize each category to its percentage of 100

- **Manual marks feature:**
  - "Add Manual Mark" button per student opening a small form (label, score, max_score)
  - Saves to `gradebook_manual_marks` table
  - Inline edit/delete existing manual marks

- **Final grade column:** Shows computed total out of 100 with color-coded badge (green ≥ 80, yellow ≥ 60, red < 60)

- **Export option** (future): CSV download of the gradebook

### 6. RLS Policies for New Tables

```sql
-- lesson_materials: viewable by all authenticated, manageable by course instructors/admins
CREATE POLICY "Anyone can view lesson materials" ON public.lesson_materials
  FOR SELECT USING (true);
CREATE POLICY "Instructors manage lesson materials" ON public.lesson_materials
  FOR ALL USING (
    EXISTS (SELECT 1 FROM lessons l JOIN course_sections cs ON cs.id = l.section_id
            JOIN courses c ON c.id = cs.course_id
            WHERE l.id = lesson_materials.lesson_id AND c.instructor_id = auth.uid())
    OR has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin')
  );

-- gradebook_manual_marks: instructors/admins manage, students view own
CREATE POLICY "Students view own marks" ON public.gradebook_manual_marks
  FOR SELECT USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Instructors manage marks" ON public.gradebook_manual_marks
  FOR ALL USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'instructor'));
```

### Files to Create/Edit

- **New migration SQL** (via migration tool)
- **Edit**: `src/pages/admin/course-management/QuizBuilder.tsx` — optional course_id
- **Edit**: `src/pages/admin/course-management/QuizDashboard.tsx` — show independent quizzes
- **Edit**: `src/pages/admin/course-management/AssignmentTab.tsx` — optional course_id
- **Edit**: `src/pages/admin/course-management/LessonMakerTab.tsx` — attach quiz/assignment picker
- **Rewrite**: `src/pages/admin/course-management/GradebookTab.tsx` — advanced weighted gradebook with manual marks

### Implementation Sequence

1. Run database migration (nullable course_id + new tables)
2. Update QuizBuilder + QuizDashboard (decouple from courses)
3. Update AssignmentTab (decouple from courses)
4. Update LessonMakerTab (material picker modals)
5. Rewrite GradebookTab (weighted scoring + manual marks)
6. Update types file after migration

