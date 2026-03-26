

## Plan: Advanced E-Book Management System

### Overview
Add a full admin e-book management module with CRUD, enhanced metadata fields, statistics, and secure anti-piracy delivery. Also fix the missing admin sidebar entry.

### Database Changes

**Alter `ebooks` table** — add missing columns for the advanced workflow:
```sql
ALTER TABLE ebooks
  ADD COLUMN tags text[] DEFAULT '{}',
  ADD COLUMN sub_writers text[] DEFAULT '{}',
  ADD COLUMN age_restriction text DEFAULT 'none',
  ADD COLUMN meta_keywords text DEFAULT '',
  ADD COLUMN seo_keywords text DEFAULT '',
  ADD COLUMN gallery_urls text[] DEFAULT '{}',
  ADD COLUMN file_format text DEFAULT 'pdf',
  ADD COLUMN download_count integer DEFAULT 0,
  ADD COLUMN total_revenue numeric DEFAULT 0;
```

**Create `ebook_access_tokens` table** — for secure, session-bound, expiring file access:
```sql
CREATE TABLE ebook_access_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ebook_id uuid NOT NULL,
  user_id uuid NOT NULL,
  token text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE ebook_access_tokens ENABLE ROW LEVEL SECURITY;
-- Users can only access their own tokens
CREATE POLICY "Users manage own tokens" ON ebook_access_tokens
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
```

### New Edge Function: `ebook-secure-access/index.ts`

Handles anti-piracy file delivery:
- Accepts `{ ebook_id, token }` from authenticated user
- Validates token exists, belongs to user, not expired, not used
- Marks token as used (single-use)
- Fetches the actual `file_url` from the ebooks table (server-side only, never exposed to client)
- Returns a temporary signed redirect URL or streams the file content with `Content-Disposition: inline` (no download header)
- Token generation endpoint: creates a short-lived token (5 min TTL) for the authenticated user

### Files to Create/Modify

| Action | File | Purpose |
|--------|------|---------|
| Migration | SQL | Add columns to ebooks, create ebook_access_tokens |
| Create | `src/pages/admin/AdminEbooks.tsx` | Full admin ebook management page with Library view, Add/Edit form, Statistics modal |
| Create | `supabase/functions/ebook-secure-access/index.ts` | Secure token-based file access |
| Edit | `src/components/layout/AdminSidebar.tsx` | Add "E-Books" menu item |
| Edit | `src/App.tsx` | Add admin ebooks route |
| Edit | `src/pages/ebooks/EbookDetail.tsx` | Replace direct iframe with secure token-based viewer |

### Admin E-Books Page (`AdminEbooks.tsx`)

**Library View (default tab)**:
- Card grid showing each ebook: cover image, title, author, category, tags, prices, publish status
- Search + category filter
- "Statistics" button per ebook opens a dialog showing: download count, total revenue (from completed orders), unique purchasers count
- Bulk actions: publish/unpublish, delete

**Add/Edit E-Book Form (dialog or full page)**:
Sections matching the spec:
1. **Primary Info**: Title, Description (rich text or textarea)
2. **Classification**: Category dropdown (from categories table), Tags input (comma-separated or chip-based)
3. **Restrictions & Pricing**: Age restriction select (None/13+/16+/18+), Regular Price, Sale Price
4. **Authorship**: Primary Writer, Sub-Writers (dynamic add/remove inputs)
5. **Media Assets**: Featured Image upload (via Cloudinary), Gallery images (multiple upload)
6. **SEO & Metadata**: Meta Keywords, SEO Keywords textareas
7. **File Upload**: Secure upload supporting PDF/DOCX/EPUB via Cloudinary documents category
8. **Publish toggle**

### Anti-Piracy Implementation

1. `file_url` is NEVER sent to the client — the ebooks query in student-facing pages excludes this column
2. When a purchased user clicks "Read Now":
   - Client calls edge function to generate a short-lived access token (5 min)
   - Client uses the token to request the file via the secure access endpoint
   - Edge function validates token, streams the PDF with headers preventing download (`Content-Disposition: inline`, no caching)
   - Token is single-use — cannot be reused or shared
3. For the admin, `file_url` is visible and editable (admin RLS)

### Sidebar Fix

Add to `bottomItems` in AdminSidebar:
```
{ title: 'E-Books', url: '/admin/ebooks', icon: BookOpen }
```

### Route Addition

In App.tsx admin routes:
```
<Route path="ebooks" element={<AdminEbooks />} />
```

### Statistics Calculation

Revenue and download stats are computed from:
- `order_items` where `item_type = 'ebook'` joined with `orders` where `status = 'completed'`
- `ebook_access_tokens` count for download/view tracking
- Aggregated per ebook in a dialog

### Implementation Sequence
1. Database migration (alter ebooks + create ebook_access_tokens)
2. Create secure access edge function
3. Create AdminEbooks.tsx with library view, form, and statistics
4. Update AdminSidebar + App.tsx routes
5. Update EbookDetail.tsx to use secure token-based viewing

