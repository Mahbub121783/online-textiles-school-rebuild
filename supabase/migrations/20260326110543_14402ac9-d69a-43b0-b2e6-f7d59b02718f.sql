CREATE TABLE ebook_reading_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ebook_id uuid NOT NULL REFERENCES ebooks(id) ON DELETE CASCADE,
  current_page integer DEFAULT 1,
  total_pages integer DEFAULT 0,
  progress_pct numeric DEFAULT 0,
  reading_mode text DEFAULT 'light',
  font_size integer DEFAULT 16,
  brightness integer DEFAULT 100,
  highlights jsonb DEFAULT '[]',
  notes jsonb DEFAULT '[]',
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, ebook_id)
);
ALTER TABLE ebook_reading_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own reading progress" ON ebook_reading_progress
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);