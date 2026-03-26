
ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS negative_marks numeric DEFAULT 0;
ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS is_instruction boolean DEFAULT false;
ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS sequence_items jsonb DEFAULT '[]'::jsonb;
ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS timer_seconds integer;

ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS timer_mode text DEFAULT 'global';
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS anti_cheat_enabled boolean DEFAULT false;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS randomize_questions boolean DEFAULT false;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS randomize_options boolean DEFAULT false;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS lock_ip boolean DEFAULT false;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS auto_submit_on_blur boolean DEFAULT false;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS status text DEFAULT 'draft';
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS quiz_number text;

ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS admin_feedback text;
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS manual_overrides jsonb DEFAULT '{}'::jsonb;
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS time_spent_seconds integer;
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS ip_address text;
