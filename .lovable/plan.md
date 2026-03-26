

## Plan: CMS Refinement, Instructor Parity, and Student Experience Upgrade

### Critical Issues Found

1. **CourseDetail.tsx uses hardcoded mock data** — never fetches from Supabase. Students see a fake course regardless of the slug. This is the most critical bug.
2. **Instructor portal missing CMS features** — Admin CMS has Lessons library, Gradebook, and Certificates tabs. Instructors have none of these, so they cannot manage standalone lessons, view student grades, or issue certificates.
3. **Realtime coverage gaps** — Instructor realtime does not listen for `lessons`, `quizzes`, `assignments`, `quiz_attempts`, or `assignment_submissions` changes. Student realtime does not listen for `lesson_progress` or `certificates`.
4. **No Q&A / Discussion system** — Notification types reference `qa_answered` but no Q&A table or UI exists anywhere.
5. **Student "Continue Learning" always goes to course detail page** — should navigate directly to the last-played or next-uncompleted lesson.

---

### Changes

#### 1. Rewrite CourseDetail.tsx — Fetch Real Data from Supabase
- Fetch course by slug from `courses` table with joined `categories`, `user_profiles` (instructor)
- Fetch `course_sections` with nested `lessons` for the curriculum tab
- Fetch `reviews` for the reviews tab
- Show real enrollment status; if enrolled, show "Continue Learning" button that links to the first uncompleted lesson
- Show real instructor profile, real ratings, real lesson counts

#### 2. Add Missing CMS Routes to Instructor Portal
Add new sidebar items and routes for:
- **Lessons Library** (`/instructor/lessons`) — reuse or adapt `LessonMakerTab` so instructors can manage their standalone lesson library
- **Gradebook** (`/instructor/gradebook`) — reuse `GradebookTab` scoped to the instructor's courses
- **Certificates** (`/instructor/certificates`) — view certificates issued for their courses

Update `InstructorSidebar.tsx` to include these 3 new nav items.
Update `InstructorLayout` routes in `App.tsx`.

#### 3. Create Q&A Discussion System
**Database migration** — new `discussions` table:
```sql
CREATE TABLE public.discussions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL,
  lesson_id uuid,
  user_id uuid NOT NULL,
  parent_id uuid,           -- for threaded replies
  content text NOT NULL,
  is_answered boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);
-- RLS: enrolled students + instructor + admin can read/write
```

**UI Integration:**
- Add "Q&A" tab in `LessonPlayer.tsx` — students can ask questions per lesson
- Add "Q&A" tab in the instructor's course view to see and answer questions
- When instructor replies, auto-notify the student via `qa_answered` notification

#### 4. Expand Realtime Coverage
**Instructor realtime** — add listeners for:
- `lessons` — invalidate `['instructor-lessons']`
- `quizzes` — invalidate `['instructor-quizzes']`
- `assignments` — invalidate `['instructor-assignments']`
- `quiz_attempts` — invalidate `['quiz-attempt-counts']`
- `assignment_submissions` — invalidate `['instructor-submissions']`
- `discussions` — invalidate `['course-discussions']`

**Student realtime** — add listeners for:
- `lesson_progress` — invalidate `['lesson-progress']`
- `certificates` — invalidate `['cert-count']`
- `discussions` — invalidate `['lesson-discussions']`

#### 5. Student Experience Improvements
- **Smart "Continue Learning"** button on dashboard: navigate to `/learn/{slug}/{nextLessonId}` based on `lesson_progress` data (find first uncompleted lesson)
- **Course progress detail**: clicking a course card on MyCourses shows sections with checkmarks per lesson
- **Recently completed badge animation** on dashboard overview

#### 6. UI Polish
- Add loading skeletons (Skeleton component) to CourseDetail, MyCourses cards, and dashboard stats instead of plain "Loading..." text
- Add empty state illustrations to Q&A tabs
- Consistent card hover effects across all portals

---

### Files to Create/Edit

| Action | File | Purpose |
|--------|------|---------|
| Migration | SQL | Create `discussions` table + RLS |
| Rewrite | `src/pages/courses/CourseDetail.tsx` | Fetch real data from Supabase |
| Create | `src/pages/instructor/InstructorLessons.tsx` | Lesson library for instructors |
| Create | `src/pages/instructor/InstructorGradebook.tsx` | Gradebook scoped to instructor |
| Create | `src/pages/instructor/InstructorCertificates.tsx` | Certificates for instructor's courses |
| Edit | `src/components/layout/InstructorSidebar.tsx` | Add Lessons, Gradebook, Certificates nav |
| Edit | `src/App.tsx` | Add instructor routes + lazy imports |
| Edit | `src/hooks/useRealtime.ts` | Expand all 3 realtime hooks |
| Edit | `src/pages/learn/LessonPlayer.tsx` | Add Q&A tab |
| Edit | `src/pages/dashboard/DashboardOverview.tsx` | Smart continue-learning navigation |
| Edit | `src/pages/dashboard/MyCourses.tsx` | Direct lesson navigation |

### Implementation Sequence
1. Database migration (discussions table)
2. Rewrite CourseDetail to use real Supabase data
3. Add instructor CMS routes (Lessons, Gradebook, Certificates)
4. Build Q&A discussion UI in LessonPlayer + instructor view
5. Expand realtime hooks
6. Student UX improvements (smart continue, progress detail)

