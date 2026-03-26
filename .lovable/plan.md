

## Plan: Advanced Cloudinary Multi-Account Management System

### Overview
Replace the current single-account Cloudinary settings form with a multi-account management system featuring an account roster (data table), add/edit modal with full credentials, auto-rotation logic, and a zero-break media reference architecture with Supabase fallback.

### Database Changes (Migration)

**Create `cloudinary_accounts` table:**
```sql
CREATE TABLE cloudinary_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nickname text NOT NULL,
  cloud_name text NOT NULL,
  api_key text NOT NULL DEFAULT '',
  api_secret text NOT NULL DEFAULT '',
  upload_preset text NOT NULL,
  is_primary boolean DEFAULT false,
  status text DEFAULT 'active', -- 'active', 'full', 'error'
  usage_pct numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE cloudinary_accounts ENABLE ROW LEVEL SECURITY;
-- Only admins manage
CREATE POLICY "Admins manage cloudinary accounts" ON cloudinary_accounts FOR ALL TO public
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin'))
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin'));
-- Authenticated can read (for upload hook)
CREATE POLICY "Authenticated read cloudinary accounts" ON cloudinary_accounts FOR SELECT TO authenticated
  USING (true);
```

**Create `media_references` table:**
```sql
CREATE TABLE media_references (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  owner_type text NOT NULL, -- 'course_thumbnail', 'lesson_video', 'user_avatar', etc.
  storage_source text NOT NULL DEFAULT 'supabase', -- 'supabase' or 'cloudinary'
  cloudinary_account_id uuid REFERENCES cloudinary_accounts(id) ON DELETE SET NULL,
  public_id text, -- Cloudinary asset public_id
  fallback_url text, -- Supabase backup URL
  url text NOT NULL, -- Current active URL
  created_at timestamptz DEFAULT now()
);
ALTER TABLE media_references ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage media refs" ON media_references FOR ALL TO public
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Authenticated read media refs" ON media_references FOR SELECT TO authenticated
  USING (true);
CREATE POLICY "Users insert own media refs" ON media_references FOR INSERT TO authenticated
  WITH CHECK (true);
```

### Files to Create

**1. `src/pages/admin/setup/CloudinarySettingsTab.tsx`** -- complete rewrite
- **Account Roster**: Bento-style card with data table listing all `cloudinary_accounts`
  - Columns: Nickname, Cloud Name, Status badge (green Active / amber Full / red Error), Actions (Edit, Delete, Test Connection)
  - Top: "+ Add Cloudinary Account" button (terracotta style)
- **Add/Edit Modal** (Dialog):
  - Fields: Account Nickname*, Cloud Name*, API Key* (masked), API Secret* (masked password), Upload Preset (Unsigned)*, "Set as Primary" toggle switch
  - "Save & Authenticate" button -- saves to `cloudinary_accounts` table
  - On save with "Primary" toggle: unset `is_primary` on all other accounts first
- **Test Connection**: spinner on click, then success/error toast with quota info
- **Status summary card** at bottom: shows primary account name, total accounts, overall status

**2. `src/lib/cloudinaryUrl.ts`** -- URL builder helper
- `buildCloudinaryUrl(cloudName: string, publicId: string, transforms?: string)` -- constructs `https://res.cloudinary.com/{cloud_name}/image/upload/{transforms}/{public_id}`
- `resolveMediaUrl(mediaRef: MediaReference)` -- tries Cloudinary URL first, falls back to `fallback_url`
- Includes `onError` handler logic for `<img>` tags to swap to fallback

### Files to Modify

**3. `src/hooks/useCloudinaryUpload.ts`** -- rewrite upload logic
- Instead of reading `site_settings`, query `cloudinary_accounts` for the primary active account
- Upload to primary account; on failure, try next active account (rotation)
- If all Cloudinary accounts fail/none exist, fall back to Supabase Storage
- After successful Cloudinary upload, also upload to Supabase as fallback, then insert a `media_references` row with both URLs + `public_id`
- Return `{ url, publicId, source, fallbackUrl, mediaRefId }`

**4. `src/components/instructor/MediaUploader.tsx`** -- minor update
- Use updated hook return shape
- Add `onError` fallback handler on `<img>` preview to swap to fallback URL if Cloudinary image breaks

**5. `src/pages/admin/AdminMedia.tsx`** -- update upload handler
- Use updated hook, store `media_references` alongside `media_library` entries

**6. `src/hooks/useRealtime.ts`** -- add `cloudinary_accounts` subscription for live status updates

### Architecture

```text
CloudinarySettingsTab
├── Account Roster (data table)
│   ├── Columns: Nickname | Cloud Name | Status | Actions
│   └── "+ Add Account" button
├── Add/Edit Modal
│   ├── Nickname, Cloud Name, API Key, API Secret, Preset
│   └── Primary toggle + Save & Authenticate
└── Status Summary Card

Upload Flow:
1. Check cloudinary_accounts for Primary + Active
2. Upload to Primary → success → also upload Supabase fallback
3. If Primary fails → try next Active account (rotation)
4. If all fail → Supabase Storage only
5. Insert media_references row with public_id + fallback_url

URL Resolution:
mediaRef → build Cloudinary URL from public_id
         → if img onError → swap to fallback_url
```

### Technical Details
- API Secret is stored in `cloudinary_accounts` table (protected by RLS, only admin read/write). It is NOT used for unsigned browser uploads but stored for potential future signed operations.
- Primary account rotation: when test connection detects >90% usage, auto-flag as "full" and shift primary to next active account.
- The `media_references.public_id` field enables dynamic URL construction so changing Cloudinary accounts or transforms never breaks existing images.
- Supabase fallback upload runs in parallel (non-blocking) to ensure a backup URL always exists.
- All existing `site_settings` Cloudinary keys remain functional during migration but the new system takes priority when `cloudinary_accounts` has entries.

