

## Plan: Google Drive Link Submission with Server-Side Validation

### Overview
Add a guided Google Drive link submission flow for students with step-by-step instructions, client-side URL format validation, and a Supabase Edge Function that verifies the link's sharing permissions are set to "Anyone with the link" before accepting the submission.

### How It Works
1. Students see a visual guide with numbered steps on how to upload to Google Drive and share the link
2. When they paste a Drive link, the system validates the URL format client-side
3. On submit, an Edge Function checks if the link is publicly accessible by attempting to fetch file metadata via Google Drive's public export endpoint
4. If the file is restricted, the submission is rejected with a clear error message
5. Admin/instructor grading dialogs show the Drive link with a recognizable icon

### Implementation

#### 1. Create Edge Function: `validate-drive-link`
**File: `supabase/functions/validate-drive-link/index.ts`**

- Accept `{ url: string }` in the request body
- Extract the Google Drive file ID from various URL formats (`/file/d/ID`, `id=ID`, `/open?id=ID`)
- Attempt to fetch `https://drive.google.com/uc?export=download&id={fileId}` with `redirect: 'manual'`
- If the response is a redirect to the actual file (status 302/303 to a content URL), the link is public -- return `{ valid: true }`
- If the response redirects to a login/permission page, return `{ valid: false, error: "This Google Drive link is restricted. Please set sharing to 'Anyone with the link' and try again." }`
- Include CORS headers and JWT auth check

#### 2. Update `AssignmentSubmit.tsx` (Student Submission Page)
- Replace the generic "File URL" input with a dedicated **Google Drive Link** section
- Add a visual instruction card with 4 numbered steps:
  1. Complete your assignment
  2. Upload the file to Google Drive
  3. Click 'Share' and set access to 'Anyone with the link'
  4. Copy and paste the link below
- Add client-side regex validation for Google Drive URL patterns
- On submit, call `supabase.functions.invoke('validate-drive-link', { body: { url } })` before saving
- Show specific error toast if link is restricted
- Show a green checkmark when validation passes

#### 3. Update `AssignmentTab.tsx` (Admin Grading View)
- In the grade dialog, when `file_url` contains a Google Drive link, show it with a Drive icon and "Open in Google Drive" label
- Display a small badge indicating "Google Drive" vs generic link

#### 4. Update `InstructorAssignments.tsx` (Instructor Grading View)
- Same Drive link display enhancement in the grading modal

### Files to Create/Edit
- **Create**: `supabase/functions/validate-drive-link/index.ts`
- **Edit**: `src/pages/assignment/AssignmentSubmit.tsx`
- **Edit**: `src/pages/admin/course-management/AssignmentTab.tsx`
- **Edit**: `src/pages/instructor/InstructorAssignments.tsx`

### Technical Details
- Google Drive file ID extraction regex: `/\/file\/d\/([a-zA-Z0-9_-]+)|[?&]id=([a-zA-Z0-9_-]+)/`
- Public access check: HEAD/GET request to `https://drive.google.com/uc?export=download&id={ID}` -- a restricted file redirects to an accounts.google.com login page, while a public file redirects to a download URL or returns content directly
- No Google API key is needed for this check since we're only verifying public accessibility
- The edge function uses `redirect: 'manual'` to inspect the redirect location without following it

