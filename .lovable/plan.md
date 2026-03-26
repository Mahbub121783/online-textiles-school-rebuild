

## Plan: Advanced E-Book Reader with DRM, Reading Progress & Premium UI

### Current State
- Purchase-to-read flow exists: order_items + ebook-secure-access edge function with token-based access
- MyEbooks page shows purchased titles with "Read Now" linking to EbookDetail
- EbookDetail renders purchased ebooks in a basic iframe with the raw Cloudinary URL
- No reading progress tracking, no reader UI controls, no DRM beyond token gating
- The iframe approach exposes the file URL in browser DevTools network tab

### Problem
The current iframe-based reader provides zero content protection (URL visible in network tab), no reading experience features, and no session persistence. The file URL, once obtained, can be shared freely.

### Architecture

**Approach: Client-side PDF.js renderer** — instead of passing a raw URL to an iframe (which exposes the file), the edge function will **proxy the file bytes** directly. The client receives raw binary data (never a URL) and renders it page-by-page using PDF.js canvas rendering. This makes the content exist only in memory, never as a downloadable link.

```text
Student clicks "Read Now"
  → Edge function validates token + purchase
  → Edge function fetches PDF from Cloudinary
  → Streams raw bytes back (Content-Type: application/pdf)
  → Client receives ArrayBuffer (no URL exposed)
  → PDF.js renders pages to <canvas> elements
  → Canvas cannot be easily saved/shared
```

### Database Changes

**Create `ebook_reading_progress` table:**
```sql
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
```

### Edge Function Update: `ebook-secure-access`

Add a new action `stream_file`:
- Validates token (same as access_file)
- Fetches the actual PDF from Cloudinary using `fetch(file_url)`
- Returns the raw bytes with `Content-Type: application/pdf`, `Content-Disposition: inline`, and cache-busting headers
- The URL is never sent to the client — only binary data

### New Component: `EbookReader.tsx`

A full-screen, premium reading interface with:

**Display Controls:**
- Light / Night (dark) / Sepia mode toggle
- Font size slider (affects text overlay readability settings)
- Brightness control via CSS filter on the canvas

**Navigation:**
- Page-by-page rendering via PDF.js
- Page number input for direct jump
- Previous/Next buttons and keyboard arrow support
- Progress bar at the bottom showing % read

**Annotations (stored in `ebook_reading_progress.highlights` and `.notes` as JSONB):**
- Text selection creates highlight (stored as page + coordinates)
- Notes panel to add/view notes per page

**Session Persistence:**
- On page turn: debounced save of `current_page`, `progress_pct`, `reading_mode`, `font_size` to `ebook_reading_progress`
- On open: restore last position automatically

**DRM Protections:**
- Right-click disabled on reader container
- `user-select: none` on canvas container
- Print media query hides content: `@media print { .reader { display: none } }`
- No download button, no URL exposure
- `contextmenu` event blocked
- Canvas rendering (not selectable text)

### Route Addition

Add `/read/:ebookId` route in App.tsx pointing to the new EbookReader component. MyEbooks and EbookDetail "Read Now" buttons navigate here instead of loading inline iframe.

### Files to Create/Modify

| Action | File | Purpose |
|--------|------|---------|
| Migration | SQL | Create `ebook_reading_progress` table |
| Rewrite | `supabase/functions/ebook-secure-access/index.ts` | Add `stream_file` action that proxies PDF bytes |
| Create | `src/pages/ebooks/EbookReader.tsx` | Full-screen premium reader with PDF.js, DRM, annotations, progress |
| Edit | `src/App.tsx` | Add `/read/:ebookId` route |
| Edit | `src/pages/ebooks/EbookDetail.tsx` | Change "Read Now" to navigate to `/read/:ebookId` |
| Edit | `src/pages/dashboard/MyEbooks.tsx` | Change "Read Now" to navigate to `/read/:ebookId` |

### Implementation Sequence
1. Database migration for reading progress table
2. Update edge function with `stream_file` action
3. Build EbookReader component with PDF.js, controls, DRM, and progress persistence
4. Wire up routes and update existing Read Now buttons

