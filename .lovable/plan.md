

## Plan: E-Book System Full Audit & Improvements

### Issues Found

**Critical Bugs:**
1. **Double token consumption in EbookReader** — `loadPdf()` first calls `supabase.functions.invoke('stream_file')` (line 91) which consumes the token but fails to parse binary as JSON, then attempts a raw `fetch` with the same already-used token. The fallback generates a 2nd token, wasting the first.
2. **Missing `increment_ebook_download` DB function** — Edge function calls `rpc("increment_ebook_download")` but no such function exists in the database. Silently fails due to `.catch(() => {})`.
3. **`file_url` leaks to client** — `EbookCatalog` uses `select('*')` and `MyEbooks` uses `select('*')`, exposing `file_url` to the browser. Only RLS hides it from non-admins, but the current user is super_admin so it's visible in network tab.

**UX/Security Issues:**
4. No touch/swipe support on mobile reader.
5. No smooth page transition animations.
6. No table of contents or bookmark feature.
7. Reader has no "last read" indicator on the My eBooks page (progress % not shown).
8. EbookCatalog has no category filter dropdown.
9. No loading skeleton for EbookDetail page.

### Implementation Plan

**1. Fix EbookReader loadPdf (critical)**
- Remove the wasteful `supabase.functions.invoke` call for `stream_file`
- Go directly to raw `fetch` with a single token
- Cleaner error handling

**2. Create `increment_ebook_download` DB function (migration)**
```sql
CREATE OR REPLACE FUNCTION increment_ebook_download(_ebook_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER AS $$
  UPDATE ebooks SET download_count = COALESCE(download_count, 0) + 1 WHERE id = _ebook_id;
$$;
```

**3. Secure client-side queries**
- `EbookCatalog`: explicitly select columns excluding `file_url`
- `MyEbooks`: explicitly select columns excluding `file_url`
- `EbookDetail`: already excludes `file_url` (good)

**4. Mobile touch/swipe navigation**
- Add touch event handlers (touchstart/touchend) to detect left/right swipe for page turns
- Smooth canvas fade transition between pages

**5. Reading progress on My eBooks**
- Query `ebook_reading_progress` in `MyEbooks` and display a progress bar under each book card
- Show "Resume from page X" label

**6. Category filter on EbookCatalog**
- Fetch categories and add a dropdown filter alongside search

**7. Edge function cleanup**
- Remove duplicated `access_file` legacy action (consolidate into `stream_file`)
- Add rate limiting comment for future

### Files to Create/Modify

| Action | File | Purpose |
|--------|------|---------|
| Migration | SQL | Create `increment_ebook_download` function |
| Edit | `src/pages/ebooks/EbookReader.tsx` | Fix double-token bug, add swipe, page transitions |
| Edit | `src/pages/ebooks/EbookCatalog.tsx` | Exclude `file_url`, add category filter |
| Edit | `src/pages/dashboard/MyEbooks.tsx` | Exclude `file_url`, show reading progress |
| Edit | `supabase/functions/ebook-secure-access/index.ts` | Remove legacy `access_file`, clean up |

### Implementation Sequence
1. Database migration (create increment function)
2. Fix EbookReader double-token bug + add swipe + transitions
3. Secure EbookCatalog and MyEbooks queries + add progress/filter UI
4. Clean up edge function

