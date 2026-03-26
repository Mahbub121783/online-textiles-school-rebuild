

## Plan: Fix Quiz Creation & Advanced Results Ranking Board

### Problem Analysis
1. **Quiz Dashboard**: No pagination -- when quizzes exceed default query limits, they won't show. Need pagination for 200+ quizzes with proper "Create New Quiz" flow.
2. **Results Board**: Currently a basic table. Needs an intelligent auto-ranking leaderboard with avatar, name, student ID, marks, and position -- sorted by score with tied-rank handling.

### Changes

#### 1. QuizDashboard.tsx -- Pagination & Scale
- Add `page` state with page size of 24 (cards per page)
- Use `.range()` on the Supabase query for server-side pagination
- Add pagination controls (Previous/Next + page indicator) at the bottom
- Add total count query using `{ count: 'exact', head: true }`
- Ensure "Create New Quiz" button remains prominent and functional

#### 2. QuizResultsBoard.tsx -- Advanced Ranking Leaderboard
- Replace the basic table with an auto-ranked leaderboard:
  - Sort attempts by `percentage` DESC, then `time_spent_seconds` ASC (faster = higher rank)
  - Handle tied ranks (same percentage = same position)
  - Each row shows: **Position badge** (gold/silver/bronze for top 3), **Avatar** (from `user_profiles.avatar_url`, fallback initials), **Student name**, **Roll ID** (from `user_profiles.roll_id`), **Score** (marks/total + percentage), **Pass/Fail badge**, **Time spent**
- Add summary stats at top: Total submissions, Average score, Pass rate, Highest score
- Keep existing Justify dialog and CSV export (add Position and Roll ID to CSV)
- Auto-recalculate rankings when feedback/overrides are saved

### Files to Modify
1. `src/pages/admin/course-management/QuizDashboard.tsx` -- add pagination
2. `src/pages/admin/course-management/QuizResultsBoard.tsx` -- complete rewrite with ranking leaderboard

### No Database Changes Required
- `user_profiles` already has `avatar_url` and `roll_id`
- `quiz_attempts` already has all scoring fields

