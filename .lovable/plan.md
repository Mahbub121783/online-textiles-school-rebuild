

## Plan: Curriculum Builder Redesign

### Problems Identified
1. **Topic title editing broken** — The `Input` is inside `CollapsibleTrigger`, so clicks toggle the collapsible instead of focusing the input. The `onClick stopPropagation` exists but the trigger wrapper still captures events.
2. **No topic description** — `course_sections` table lacks a `description` column.
3. **Lesson/Quiz/Assignment buttons create new items** — They should instead open a picker to search and select from existing library items, then link them to the topic.
4. **No material upload option** on assignments within curriculum.

### Changes

#### 1. Database Migration
Add `description` column to `course_sections`:
```sql
ALTER TABLE public.course_sections
  ADD COLUMN IF NOT EXISTS description text;
```

#### 2. Rewrite `CurriculumBuilder.tsx` — Fix Layout and Add Pickers

**Topic Header Fix:**
- Separate the title editing area from the collapsible trigger. Use a dedicated header `div` with the title `Input` (editable inline with a pencil icon or direct edit), delete button, and a separate collapse toggle button. This prevents click conflicts.
- Add a description `Textarea` below the title inside the collapsible content area, saving on blur.

**Replace "+ Lesson/Quiz/Assignment" Buttons with Picker Modals:**
- When clicking "+ Lesson", open a **Lesson Picker** dialog that:
  - Fetches all lessons from the library (`section_id IS NULL` or all)
  - Shows a searchable list with title, type, duration
  - On select, updates `lesson.section_id` to the current topic's ID (linking it)
  - Also allows creating a new lesson via the existing LessonModal

- When clicking "+ Quiz", open a **Quiz Picker** dialog that:
  - Fetches all quizzes (independent ones where `section_id IS NULL` or all)
  - Searchable list with title, pass percentage
  - On select, updates `quiz.section_id` to the current topic's ID
  - Also allows creating new via QuizBuilderModal

- When clicking "+ Assignment", open an **Assignment Picker** dialog that:
  - Same pattern as above for assignments
  - On select, updates `assignment.section_id` to the current topic's ID
  - Also allows creating new via AssignmentModal

**Add "+ Material" Button:**
- Opens a material upload dialog where users can add PDFs, docs, slides as resources
- Uses `MediaUploader` for file upload
- Stores materials linked to the topic via the `lesson_materials` table or a new approach using a resources array on the section

**Unlinking:**
- When removing a lesson/quiz/assignment from a topic, set its `section_id` back to `NULL` (unlink, not delete), keeping it in the library.

#### 3. Picker Component (New: `src/components/instructor/ItemPickerModal.tsx`)
A reusable search-and-select modal for lessons, quizzes, and assignments:
- Props: `type` ('lesson' | 'quiz' | 'assignment'), `onSelect`, `onCreateNew`, `excludeIds`
- Fetches items from respective table
- Search input filters by title
- Shows items as selectable cards/rows
- "Create New" button at bottom triggers the creation modal

#### 4. Material Picker for Topics
A new "+ Material" button in the action bar that opens a dialog to:
- Upload files (PDF, DOCX, slides) via MediaUploader
- Add external links
- Store as entries in `lesson_materials` table with `material_type = 'resource'` or as JSONB on the section's `description` field — better to use a dedicated approach.

Since the `course_sections` table now has a `description` column, and materials are more granular, we'll store topic-level materials in a simple JSONB column on `course_sections`:
```sql
ALTER TABLE public.course_sections
  ADD COLUMN IF NOT EXISTS materials jsonb DEFAULT '[]'::jsonb;
```
Each material: `{ name, url, type }`.

#### 5. Files to Create/Edit

| Action | File | Purpose |
|--------|------|---------|
| Migration | SQL | Add `description` + `materials` to `course_sections` |
| Create | `src/components/instructor/ItemPickerModal.tsx` | Reusable search/select picker |
| Rewrite | `src/components/instructor/CurriculumBuilder.tsx` | Fix topic editing, add pickers, materials |

#### 6. Implementation Sequence
1. Run migration (add `description` and `materials` columns to `course_sections`)
2. Create `ItemPickerModal` component
3. Rewrite `CurriculumBuilder` with fixed layout, description panel, picker buttons, material upload

