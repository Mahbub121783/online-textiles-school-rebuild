

## Plan: File-Type Routing for Cloudinary Accounts & Supabase Storage Removal

### Overview
Add a `file_category` column to `cloudinary_accounts` so each account handles a specific file type (images, documents, video). Update the edge function to route uploads by file extension. Remove the Supabase Storage fallback — Cloudinary becomes the sole storage layer, with `media_references` storing only URLs/metadata.

### Database Changes

**Alter `cloudinary_accounts`**: Add `file_category` column.
```sql
ALTER TABLE cloudinary_accounts 
  ADD COLUMN file_category text NOT NULL DEFAULT 'images';
-- values: 'images', 'documents', 'video'
```

No other schema changes needed. The `media_references` table already stores URLs and metadata.

### Edge Function: `cloudinary-proxy/index.ts`

**File-type routing logic:**
- Detect file extension from `file_name`
- Map extension to category:
  - `images`: svg, webp, jpg, jpeg, png, gif, tiff
  - `documents`: pdf, pptx, ppt, doc, docx, ai
  - `video`: mp4, avi, mov, mkv, webm, flv, wmv, m4v, 3gp
- Filter active accounts by matching `file_category`
- If no accounts match the category, fall back to any active account (primary first)
- Use correct Cloudinary upload endpoint per category:
  - Images: `/image/upload`
  - Documents: `/raw/upload`
  - Video: `/video/upload`
- **Remove Supabase Storage fallback upload entirely** — no more parallel copy to the `media` bucket
- `fallback_url` field in response becomes null (kept for backward compatibility)

### Admin UI: `CloudinarySettingsTab.tsx`

**Add file category selector to account form:**
- Dropdown with three options: Images, Documents & Graphics, Video
- Show category badge in the accounts table alongside status
- Update the info card text: replace "Zero-Break Fallback Architecture" with "Category-Based Routing" explanation
- Show which categories have assigned accounts (warning if any category has zero active accounts)

### Upload Hook: `useCloudinaryUpload.ts`

No changes needed — it already passes `file_name` and `file_type` to the edge function. The routing is server-side.

### Media Library: `AdminMedia.tsx`

Minor: remove any references to Supabase Storage deletion logic in `deleteMutation` (currently does `supabase.storage.from('media').remove()`). Deletion should only remove the `media_library` row (and optionally call Cloudinary destroy via the proxy).

### Files to Modify

| Action | File | Purpose |
|--------|------|---------|
| Migration | SQL | Add `file_category` to `cloudinary_accounts` |
| Rewrite | `supabase/functions/cloudinary-proxy/index.ts` | Category routing, correct upload endpoints, remove Supabase Storage fallback |
| Edit | `src/pages/admin/setup/CloudinarySettingsTab.tsx` | Category selector in form, category badge in table, updated info card |
| Edit | `src/pages/admin/AdminMedia.tsx` | Remove Supabase Storage deletion from delete flow |

### Implementation Sequence
1. Database migration — add `file_category` column
2. Rewrite edge function with category routing and no Supabase fallback
3. Update CloudinarySettingsTab with category UI
4. Update AdminMedia to remove storage deletion logic

