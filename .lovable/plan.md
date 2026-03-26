

## Plan: Cloudinary Image Upload Integration

### Overview
Replace Supabase Storage uploads with Cloudinary across the app. Add a Cloudinary Settings page under Admin > Setup. The Cloudinary API key is public (publishable), so credentials are stored in `site_settings` and read client-side. Images are uploaded directly from the browser to Cloudinary's upload API endpoint, returning optimized CDN URLs with automatic format/quality transforms to eliminate latency and broken image issues.

### Architecture

```text
Admin Setup Menu
├── SMTP
├── Email Templates
└── Cloudinary (NEW)

Upload Flow:
Browser → POST to https://api.cloudinary.com/v1_1/{cloud_name}/image/upload
       → Returns secure_url with auto-format/quality
       → URL saved to Supabase DB field
```

### Files to Create

**1. `src/pages/admin/setup/CloudinarySettingsTab.tsx`**
- Settings form with fields: Cloud Name, Upload Preset (unsigned), API Key (optional, for signed uploads)
- Reads/writes to `site_settings` table (keys: `cloudinary_cloud_name`, `cloudinary_upload_preset`, `cloudinary_api_key`)
- Test Upload button to verify configuration works
- Info card explaining unsigned upload preset setup in Cloudinary dashboard

**2. `src/hooks/useCloudinaryUpload.ts`**
- Custom hook that reads Cloudinary settings from `site_settings` via `useSettings()`
- Returns an `upload(file: File)` function that:
  - POSTs to `https://api.cloudinary.com/v1_1/{cloud_name}/image/upload` with FormData (file + upload_preset)
  - Returns the `secure_url` with Cloudinary auto-format/quality transforms appended (`f_auto,q_auto`)
  - Falls back to Supabase Storage upload if Cloudinary is not configured
- Handles loading state, errors, and progress

### Files to Modify

**3. `src/components/instructor/MediaUploader.tsx`**
- Replace the direct Supabase Storage `upload()` call with the `useCloudinaryUpload` hook
- Falls back to Supabase if Cloudinary settings are missing
- Use Cloudinary's transformation URL format (`/f_auto,q_auto/`) to prevent latency and broken images

**4. `src/pages/admin/AdminMedia.tsx`**
- Update the upload handler to use Cloudinary when configured, same fallback pattern

**5. `src/pages/admin/AdminSetup.tsx`**
- Add `cloudinary` to `tabComponents` and `tabTitles` maps
- Import the new `CloudinarySettingsTab`

**6. `src/components/layout/AdminSidebar.tsx`**
- Add `{ title: 'Cloudinary', url: '/admin/setup/cloudinary', icon: Cloud }` to `setupSubItems` array

### Technical Details
- Cloudinary unsigned uploads use only `cloud_name` + `upload_preset` -- both are public/safe to store in `site_settings`
- URL transform pattern: replace `/upload/` with `/upload/f_auto,q_auto/` in returned URL for automatic WebP/AVIF delivery and quality optimization
- Fallback: if `cloudinary_cloud_name` or `cloudinary_upload_preset` are empty, upload to Supabase Storage as before
- No database schema changes needed -- reuses existing `site_settings` table
- No edge functions needed -- Cloudinary upload API is called directly from browser

