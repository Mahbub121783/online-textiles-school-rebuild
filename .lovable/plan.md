

## Plan: Student Dashboard Enhancement — Certificates, Quizzes, Assignments

### What exists now
- All three tabs (Certificates, Quizzes, Assignments) already exist in sidebar navigation and have dedicated pages
- Quizzes and Assignments show flat tables without course grouping, no locking, no deadlines
- Certificates show cards with eligibility checks but no detailed "what's missing" breakdown per course
- `lesson_progress` table tracks `completed`, `completed_at` per lesson per user
- Quizzes have `lesson_id` (linked lesson prerequisite) and `section_id`
- Assignments have `section_id` and `due_days` (relative deadline) but no absolute deadline display
- No content locking logic exists — quizzes/assignments are always accessible

### Changes

#### 1. Certificates Page — Enhanced Status Display
**File: `src/pages/dashboard/CertificatesPage.tsx`**
- Show ALL enrolled courses (not just issued certificates) — fetch enrollments with course data
- For each enrolled course: show certificate status as one of:
  - **Earned** (certificate exists) — show download button with current eligibility logic
  - **Not Passed** — show specific missing requirements: "Quiz score 45% (need 60%)", "Course 70% complete (need 100%)", "Profile 85% complete (need 100%)"
  - **In Progress** — show progress bar toward completion
- Group into two sections: "Earned Certificates" and "Pending Certificates"
- Each course card shows: course thumbnail, title, progress %, quiz/assignment scores, and a clear status badge

#### 2. Quizzes Page — Course Grouping, Locking, Deadlines
**File: `src/pages/dashboard/QuizzesPage.tsx`**
- **Course-based grouping**: Group quizzes by course using accordion/collapsible sections with course title headers
- **Prerequisite locking**: For quizzes with `lesson_id`, fetch `lesson_progress` to check if that lesson is completed. If not, show a Lock icon with "Complete lesson first" message and disable the Start button
- **Dynamic deadline**: Use quiz `created_at` + any course-level timing to show relative time remaining. For quizzes linked to lessons with `scheduled_unlock_at`, show countdown timer ("Unlocks in 2d 5h" or "Due in 3 days")
- **Card-based UI** instead of plain table — each quiz card shows: title, course name, lock status, best score badge, time limit, deadline countdown, and action button

#### 3. Assignments Page — Course Grouping, Locking, Deadlines
**File: `src/pages/dashboard/AssignmentsPage.tsx`**
- **Course-based grouping**: Same accordion pattern as quizzes, grouped by course
- **Prerequisite locking**: Assignments linked via `section_id` to a course section — check if all lessons in that section are completed via `lesson_progress`. If not, lock with specific message
- **Dynamic deadline**: Use `due_days` field from assignments table. Calculate deadline as enrollment date + `due_days`. Show countdown: "Due in 5 days", "Overdue by 2 days" with color coding (green > 3 days, amber 1-3 days, red overdue)
- **Card-based UI**: Assignment cards with course grouping, status badges, score display, deadline countdown, and submission action

#### 4. Data Fetching — Shared Lesson Progress Hook
**File: `src/hooks/useLessonProgress.ts` (new)**
- Reusable hook that fetches all `lesson_progress` records for the current user
- Returns a Map of `lesson_id -> { completed, completed_at }` for fast lookup
- Used by both QuizzesPage and AssignmentsPage for lock checks

### No database changes needed
All required columns exist: `lesson_progress.completed`, `quizzes.lesson_id`, `assignments.due_days`, `assignments.section_id`, `enrollments.completed_at/progress_pct`.

### Implementation Sequence
1. Create `useLessonProgress` hook
2. Rewrite QuizzesPage with grouping, locking, deadlines
3. Rewrite AssignmentsPage with grouping, locking, deadlines
4. Enhance CertificatesPage with per-course status breakdown

