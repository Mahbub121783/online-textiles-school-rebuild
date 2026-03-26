

## Plan: Advanced Adaptive Quiz Ecosystem

### Overview
Replace the current basic `QuizManagementTab` with a comprehensive quiz management system featuring a card-based dashboard, a drag-and-drop quiz builder with advanced question types, session-based exam controls (anti-cheat, auto-submit), and a result justification board with Excel export.

### Database Changes

**Alter `quiz_questions` table** -- add columns for new question types and negative marking:
- `negative_marks numeric default 0` -- point deduction for wrong answers
- `image_url text` -- per-question image attachment
- `is_instruction boolean default false` -- marks non-graded instruction blocks
- `sequence_items jsonb default '[]'` -- ordered items for sequence questions
- `timer_seconds integer` -- per-question timer (null = use global)

**Alter `quizzes` table** -- add advanced settings:
- `timer_mode text default 'global'` -- 'global' or 'per_question'
- `anti_cheat_enabled boolean default false` -- browser focus lock
- `randomize_questions boolean default false`
- `randomize_options boolean default false`
- `lock_ip boolean default false`
- `auto_submit_on_blur boolean default false`
- `status text default 'draft'` -- 'draft', 'live', 'ended'
- `quiz_number text` -- auto-generated QUIZ-XXX ID

**Alter `quiz_attempts` table** -- add justification fields:
- `admin_feedback text` -- admin justification per submission
- `manual_overrides jsonb default '{}'` -- per-question score overrides
- `time_spent_seconds integer`
- `ip_address text`

### Files to Create

**1. `src/pages/admin/course-management/QuizDashboard.tsx`**
- Card-based grid layout (matching reference image-10)
- Each quiz card shows: QUIZ-XXX ID, title, category (from course), status badge (Draft/Live/Ended), question count, duration, submission count
- Search bar + category filter chips
- "Create New Quiz" button opens the builder
- Quick action icons: Edit, View Live, Analytics, Settings

**2. `src/pages/admin/course-management/QuizBuilder.tsx`**
- Full workspace layout with left sidebar (question list), center (question editor/preview), right panel (element library + settings)
- Draggable question types from Element Library:
  - Multiple Choice (2-6 options)
  - True/False
  - Checkboxes (multi-select)
  - Short Answer
  - Instruction Block (non-graded)
  - Sequence/Drag-and-Drop (reorder items)
- Per-question properties: image upload, correct answer, negative marking toggle with configurable deduction (-0.25, -0.50, -1, custom)
- Question list panel with drag-to-reorder (using existing GripVertical pattern)
- Desktop/Mobile preview toggle
- Quiz Settings panel (right side): Timer Control (global vs per-question), Session Cache settings, Anti-Cheat toggles
- Save & Publish actions

**3. `src/pages/admin/course-management/QuizResultsBoard.tsx`**
- Submission list table: Student Name, Time Spent, Auto-Score, Status
- "Justify" view: click a student to see their full paper with each answer
- Manual Override: admin can change score for Short Answer questions
- Feedback Loop: text box per submission for "Admin Justification"
- Export to Excel button (CSV download matching existing pattern)
- Filter by quiz, date range

### Files to Modify

**4. `src/pages/admin/course-management/QuizManagementTab.tsx`** -- completely rewrite
- Replace table view with the QuizDashboard component
- Route sub-views: dashboard (default), builder (create/edit), results

**5. `src/pages/quiz/QuizPlayer.tsx`** -- enhance with new features
- Support new question types: checkboxes, sequence (drag-to-reorder), instruction blocks
- Per-question timer display when timer_mode is 'per_question'
- Session Cache: auto-save answers to localStorage, auto-submit on tab blur/close (visibilitychange event)
- Anti-Cheat: detect tab switches (document.hidden), warn on first, auto-submit on second
- Support negative marking in score calculation
- Support image display per question
- Randomize questions/options when quiz settings enable it

**6. `src/hooks/useRealtime.ts`** -- add quiz table subscriptions to admin channel

### Architecture

```text
QuizManagementTab (Shell)
├── QuizDashboard (card grid, default view)
│   ├── Search + Filter
│   └── Quiz Cards → Edit opens Builder, Analytics opens Results
├── QuizBuilder (workspace view)
│   ├── Left: Question List (drag-reorder)
│   ├── Center: Question Editor + Preview
│   └── Right: Element Library + Settings
└── QuizResultsBoard (grading view)
    ├── Submission Table
    ├── Justify View (per-student paper)
    └── Export to Excel
```

### Technical Details
- Drag-and-drop uses HTML5 drag API (no external library needed, matching existing patterns)
- Session cache uses `localStorage` key `quiz_session_{quizId}_{userId}` for progress persistence
- Anti-cheat uses `document.addEventListener('visibilitychange', ...)` and `beforeunload`
- Auto-submit triggers existing `submitQuiz` mutation with whatever answers are cached
- Negative marking: `finalScore = correctPoints - (wrongCount * negativeMarks)`
- Quiz number auto-generated: `QUIZ-${String(count + 1).padStart(3, '0')}`
- Excel export uses same CSV/Blob pattern as Payment Dashboard
- Question images uploaded to existing `media` storage bucket
- All quiz changes broadcast via realtime subscriptions

