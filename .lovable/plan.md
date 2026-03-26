

## Plan: Lesson Management Architecture Refinement

### Overview
Complete redesign of the admin Lessons tab into a full-featured "Lesson Library" with independent lesson creation, live class links, drip scheduling, resource management, material attachment system, admin preview, and an enhanced student-facing lesson player.

### 1. Database Migration — New Columns on `lessons` Table

Add columns to support independent lessons, live classes, drip scheduling, and multi-resource storage:

```sql
-- Make section_id nullable so lessons can exist independently
ALTER TABLE public.lessons ALTER COLUMN section_id DROP NOT NULL;

-- Add new fields
ALTER TABLE public.lessons
  ADD COLUMN IF NOT EXISTS live_class_url text,
  ADD COLUMN IF NOT EXISTS live_class_platform text DEFAULT 'zoom',
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS scheduled_unlock_at timestamptz,
  ADD COLUMN IF NOT EXISTS resources jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
```

- `live_class_url` / `live_class_platform`: Google Meet, Zoom, etc.
- `status`: 'draft' | 'published' | 'locked'
- `scheduled_unlock_at`: drip content — auto-unlock at date/time
- `resources`: JSON array of `{ name, url, type }` objects for multiple attachments per lesson
- `section_id` becomes nullable so lessons can live in the "Lesson Library" unassigned

Update RLS to allow instructors/admins to manage lessons with `section_id IS NULL`:

```sql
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
```

### 2. Rewrite `LessonMakerTab.tsx` — New Layout

Replace the current simple table with a card-based "Lesson Library" layout:

**Top bar**: Search, filter (All / Independent / By Course), status filter, "+ New Lesson" button

**Lesson cards** (grid layout): Each card shows title, type icon, status badge (Draft/Published/Locked), duration, course assignment (or "Unassigned"), linked materials count, and action buttons (Edit, Preview, Delete)

**Lesson Editor** — full-width dialog/drawer with tabbed sections:
- **Basic Info** tab: Title (required), Rich-text Description (using existing RichTextEditor), Duration, Lesson Type (Video/Text/PDF/Live Class)
- **Content** tab: 
  - Video URL field with platform selector (YouTube, Google Drive, Vimeo, Upload)
  - Live Class URL with platform selector (Zoom, Google Meet, Custom)
  - Anti-download: render videos in iframe with `sandbox` attributes, add `controlsList="nodownload"` for HTML5 video, overlay transparent div to block right-click
- **Access Control** tab:
  - Status: Draft / Published / Locked
  - Free Preview toggle
  - Scheduled Unlock date/time picker (drip content)
- **Resources** tab:
  - Multi-resource manager: Add multiple files (upload via MediaUploader) or external links
  - Each resource: name, URL, type badge
  - Stored as JSON array in `resources` column
- **Materials** tab:
  - Quick-add "+" buttons for Quiz, Assignment
  - Search/select picker (reuse existing material picker pattern)
  - Shows linked quizzes/assignments as removable chips

### 3. Admin Preview Modal

New "Preview" button on each lesson card opens a modal that renders the lesson exactly as students would see it:
- Video player area (iframe embed)
- Rich-text description rendered as HTML
- Resources list with download links
- Linked quizzes shown with "Start Quiz" button (disabled in preview)
- Linked assignments shown with "Start Assignment" button (disabled in preview)
- Live class link displayed if present

### 4. Enhanced Student Lesson Player (`LessonPlayer.tsx`)

Upgrade the existing player with:

- **Video security**: Add `sandbox="allow-scripts allow-same-origin"` to iframes, overlay div to prevent right-click/download, CSS `pointer-events` overlay
- **Below video content area** with tabbed sections:
  - **Overview**: Rich HTML description (rendered via `dangerouslySetInnerHTML` with content from RichTextEditor)
  - **Quizzes**: Cards for each linked quiz showing title, deadline (if any), "Start Quiz" button navigating to `/quiz/:quizId`
  - **Assignments**: Cards for each linked assignment showing title, submission deadline, "Start Assignment" button navigating to `/assignment/:assignmentId`
  - **Materials**: List of downloadable resources with file type icons
  - **Live Class**: Join button linking to live class URL (opens in new tab)
- **Drip content enforcement**: If `scheduled_unlock_at` is in the future, show a locked state with countdown instead of content
- **Responsive design**: Mobile-friendly tabs, collapsible sidebar

### 5. Files to Create/Edit

| Action | File | Purpose |
|--------|------|---------|
| Migration | SQL | Add columns, update RLS |
| Rewrite | `src/pages/admin/course-management/LessonMakerTab.tsx` | Full lesson library with card layout, tabbed editor |
| Create | `src/components/admin/LessonPreviewModal.tsx` | Admin preview modal |
| Rewrite | `src/pages/learn/LessonPlayer.tsx` | Enhanced student view with quizzes, assignments, materials tabs |
| Update | `src/integrations/supabase/types.ts` | Auto-updated after migration |

### 6. Implementation Sequence

1. Run database migration (nullable section_id + new columns + RLS update)
2. Rewrite LessonMakerTab with card-based library layout and tabbed editor
3. Create LessonPreviewModal component
4. Enhance LessonPlayer with material tabs, video security, drip content
5. Test end-to-end flow

### Technical Notes

- Video anti-download: CSS overlay + iframe sandbox + `controlsList="nodownload"` — these are deterrents, not absolute DRM (true DRM requires paid services)
- Resources stored as JSONB array avoids needing a separate table for simple file attachments
- The material picker (quiz/assignment linking) reuses the existing `lesson_materials` junction table
- Drip content is client-side enforced (check `scheduled_unlock_at > now()`) — for true security, add RLS check on lessons table

