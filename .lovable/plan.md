

# Course Builder Overhaul - Tutor LMS Pro Style

This plan redesigns the Course Builder and related admin/instructor course management to match the Tutor LMS Pro interface shown in the reference screenshots.

---

## Overview

Replace the current simple tabbed CourseBuilder with a professional multi-step builder featuring a sticky header with progress stepper, 70/30 split layout, rich text editing, media upload dropzones, and integrated curriculum/quiz/assignment creation -- all within the same builder page with no page reloads.

---

## 1. Redesign CourseBuilder.tsx - Step-Based Layout

**Current**: Simple tabs (Details / Curriculum / SEO) in a single column.
**New**: Three-step wizard: "1. Basics", "2. Curriculum", "3. Settings"

### Sticky Header
- Progress stepper showing steps 1-2-3 with active/completed states
- "Preview" ghost button (opens course detail in new tab)
- "Publish" dropdown button (Terracotta accent color) with options: Save Draft, Submit for Review, Publish

### Step 1: Basics (70/30 split)
**Left column (70%)**:
- Course Title input
- Course URL (slug) auto-generated
- Description using a rich toolbar (bold, italic, underline, link, lists, image embed, horizontal rule) -- implemented as a toolbar + contentEditable div since we can't add heavy deps
- "Options" box with vertical tabs: General | Content Drip | Pricing
  - General: Maximum Students input, Difficulty Level dropdown, Category, Language
  - Content Drip: placeholder toggle (future feature)
  - Pricing: Free/Paid radio toggle, Regular Price, Sale Price inputs

**Right column (30%)**:
- Visibility card: Status dropdown (Public/Private/Draft), Scheduling toggle
- Featured Image card: Dashed-border upload dropzone with preview, integrates with Supabase Storage `media` bucket
- Intro Video card: Video URL input + upload button
- Category card

### Step 2: Curriculum (full-width)
- "Add New Topic" button (Terracotta accent)
- Accordion list of Topics (sections) with drag-grip icons
- Inside each topic: nested Lessons, Quizzes, Assignments with pill buttons: "+ Lesson", "+ Quiz", "+ Assignment"
- **Add Lesson Modal**: Title, WYSIWYG editor, Video Source selector (YouTube/Vimeo/Upload), Attachments dropzone, Free Preview toggle, Duration
- **Add Quiz Modal** (inline, not separate page): Quiz Info tab (title, summary, time limit, pass %, attempts) + Questions tab with add/edit/delete questions, question type selector, correct answer toggle
- **Add Assignment Modal**: Title, Description, Instructions, Total Marks, Min Pass Mark, Due Days, Upload Attachments

### Step 3: Settings (70/30 split)
- SEO: Meta title, Meta description, OG image
- Certificate: threshold percentage
- Revenue share percentage
- Content drip settings placeholder

---

## 2. Enhanced Admin Course Management

Update `AdminCourses.tsx`:
- Add thumbnail column to table
- Add instructor avatar
- Add "Edit" action that opens the course in the instructor CourseBuilder
- Add bulk actions (approve/reject multiple)

---

## 3. Student Management & Gradebook

Update `InstructorStudents.tsx` to add:
- Course filter dropdown at top
- "Manually Enroll Student" button with email search modal
- Action menu per row: Remove Access, Reset Progress
- **Gradebook tab**: Matrix view (rows=students, columns=quizzes+assignments)
- Clicking "Pending Review" cell opens a sliding panel for grading with file download, feedback text, and score input

---

## 4. Certificate Builder (Admin)

New page `AdminCertificates.tsx`:
- Split-screen layout
- Left: Template selector dropdown, toggles for dynamic fields (Student Name, Course Title, Date, Instructor Signature, Certificate ID)
- Right: Live preview rendering a styled certificate card with the toggled fields overlaid
- Save template settings to `site_settings` table

---

## 5. Database Changes

**Migration needed**:
- Add `max_students` (integer, nullable) and `is_public` (boolean, default true) columns to `courses` table
- Add `content_drip_enabled` (boolean, default false) to `courses` table

---

## Files to Create/Modify

| File | Action |
|------|--------|
| `src/pages/instructor/CourseBuilder.tsx` | Full rewrite - 3-step wizard with 70/30 layout |
| `src/components/instructor/RichTextEditor.tsx` | New - toolbar + contentEditable component |
| `src/components/instructor/MediaUploader.tsx` | New - dropzone component using Supabase Storage |
| `src/components/instructor/CurriculumBuilder.tsx` | New - extracted curriculum tab with lesson/quiz/assignment modals |
| `src/components/instructor/LessonModal.tsx` | New - full lesson editor modal |
| `src/components/instructor/QuizBuilderModal.tsx` | New - inline quiz builder with questions |
| `src/components/instructor/AssignmentModal.tsx` | New - assignment creation modal |
| `src/components/instructor/GradebookPanel.tsx` | New - gradebook matrix + grading slide panel |
| `src/pages/instructor/InstructorStudents.tsx` | Rewrite - add enrollment manager + gradebook |
| `src/pages/admin/AdminCourses.tsx` | Enhance - thumbnails, edit links, bulk actions |
| `src/pages/admin/AdminCertificates.tsx` | New - certificate template builder |
| `src/components/layout/AdminSidebar.tsx` | Add Certificates nav item |
| `src/App.tsx` | Add `/admin/certificates` route |
| Migration SQL | Add `max_students`, `is_public`, `content_drip_enabled` to courses |

---

## Technical Notes

- Rich text editor uses `contentEditable` with `execCommand` for formatting (no external dependency needed)
- Media uploads go to the existing `media` Supabase Storage bucket
- All step navigation is client-side state (no route changes) for instant transitions
- Curriculum items (lessons, quizzes, assignments) use existing DB tables and RLS policies
- Gradebook queries join `enrollments` with `quiz_attempts` and `assignment_submissions`

