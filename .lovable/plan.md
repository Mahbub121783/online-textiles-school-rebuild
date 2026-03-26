
Fix the Cloudinary issue by correcting the signature logic and tightening the overall architecture so uploads are reliable and never break.

1. Correct the immediate signature bug
- In both `src/pages/admin/setup/CloudinarySettingsTab.tsx` and `src/hooks/useCloudinaryUpload.ts`, replace the current signature generation.
- Right now the code signs only `timestamp=...` but the request also sends `folder`, so Cloudinary expects the string to sign to include every signed parameter except `file`, `api_key`, and `signature`.
- For the test request, the signature must be generated from:
```text
folder=_lovable_test&timestamp={timestamp}{api_secret}
```
- Use deterministic parameter sorting so future optional params do not break signatures again.

2. Remove the leftover unsigned-preset dependency cleanly
- The UI already removed the field, but the DB schema/types still require `upload_preset`.
- Update the implementation so the app no longer depends on `upload_preset` anywhere in save/edit logic.
- Add a follow-up migration plan to make `cloudinary_accounts.upload_preset` nullable or give it a safe default, otherwise future inserts/edits remain inconsistent.

3. Stop exposing API secrets to all authenticated users
- Current RLS allows any authenticated user to `SELECT` full rows from `cloudinary_accounts`, which includes `api_secret`.
- Replace this with a safer design:
  - admins/super_admins can read/write full account rows
  - upload clients should not receive secrets directly
- Best approach: move signed upload generation and connection testing into a Supabase Edge Function so secrets stay server-side.

4. Refactor Cloudinary test flow
- Change “Test Connection” to call a secure server-side endpoint/edge function that:
  - reads account credentials from Supabase
  - generates the correct signature
  - performs the tiny upload
  - returns success/failure + useful error text
- Also delete the temporary test asset after a successful upload if possible, to avoid clutter.

5. Refactor upload flow for zero-break reliability
- Move actual signed Cloudinary upload orchestration out of the browser and into a secure backend flow.
- Preserve the current business logic:
  - try primary active account first
  - if it fails, try the next active account
  - if all fail, upload to Supabase
  - always store fallback metadata in `media_references`
- Ensure the client receives both the delivery URL and fallback URL.

6. Fix broken-image prevention in rendering
- `handleImgError` exists, but several places call it without a fallback URL.
- Update media consumers to load fallback data from `media_references` where possible instead of relying only on raw `file_url`.
- For `media_library`, add a reference to `media_references` or store `fallback_url` alongside the displayed asset so image recovery can actually happen.

7. Tighten admin settings UX
- Keep the advanced Cloudinary settings UI, but improve correctness:
  - show masked secret values on edit
  - validate cloud name/key/secret before save
  - show a clear reason when test fails (invalid key, invalid secret, signature mismatch, network/CORS, quota issue)
  - remove any wording that implies unsigned presets are required

8. Required implementation sequence
- Step A: fix signature generation in current browser code so the immediate error is gone
- Step B: remove schema/app dependency on `upload_preset`
- Step C: secure credentials via RLS + edge function
- Step D: update test/upload flows to use the secure backend path
- Step E: wire fallback-aware rendering into media views

Technical details
- Current confirmed root cause:
```text
Request sends:
folder=_lovable_test
timestamp=1774502891

But code signs only:
timestamp=1774502891
```
- Cloudinary therefore expects:
```text
folder=_lovable_test&timestamp=1774502891
```
before appending the API secret and hashing with SHA-1.
- The current “Authenticated read cloudinary accounts” policy is also unsafe because it exposes `api_secret` to non-admin users.
- The present fallback story is incomplete because `media_library.file_url` stores only the active URL, while some image renderers do not have access to `fallback_url`.

Files to update
- `src/pages/admin/setup/CloudinarySettingsTab.tsx`
- `src/hooks/useCloudinaryUpload.ts`
- `src/pages/admin/AdminMedia.tsx`
- `src/components/instructor/MediaUploader.tsx`
- `src/lib/cloudinaryUrl.ts`
- `src/integrations/supabase/types.ts`
- `supabase/migrations/20260326044647_bf2fdefd-c4b0-43ee-8bfe-df304d9efdb8.sql` plus a new corrective migration
- likely a new edge function for secure Cloudinary test/upload signing

Expected outcome
- Test button succeeds with valid credentials
- no more “Invalid Signature” error
- no more unsigned preset requirement
- no client-side secret exposure
- Cloudinary-first uploads remain fast
- Supabase fallback prevents broken images and latency issues when Cloudinary fails
