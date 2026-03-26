

## Plan: Footer Cleanup, Static Pages, and Instructor Application System

### 1. Footer -- Hide course categories on mobile

In `Footer.tsx`, add `hidden sm:block` to the Course Categories column so it only shows on sm+ screens, reducing footer height on mobile.

### 2. Create `instructor_applications` table

New migration to store application data separately from user_profiles:

```sql
CREATE TABLE instructor_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  expertise text NOT NULL,
  experience_years integer,
  qualification text,
  university text,
  bio text,
  linkedin_url text,
  sample_video_url text,
  motivation text,
  status text NOT NULL DEFAULT 'pending',
  admin_notes text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE instructor_applications ENABLE ROW LEVEL SECURITY;
-- Users insert own, admins manage all, users view own
```

### 3. Create static pages: About, Contact, Privacy, Terms

Create four new page components under `src/pages/static/`:
- **AboutPage.tsx** -- company mission, vision, team info, statistics
- **ContactPage.tsx** -- contact form, map placeholder, phone/email/address
- **PrivacyPage.tsx** -- standard privacy policy content for an ed-tech platform
- **TermsPage.tsx** -- terms of service content

All pages use the standard layout (Header, Footer, BottomNav) and are hardcoded with editable-friendly content. They are also linkable from the CMS dynamic pages system (admin can create `/about`, `/contact` etc. pages that override these).

### 4. Create Become an Instructor page

`src/pages/static/BecomeInstructor.tsx` -- an advanced landing page with:
- Hero section with compelling headline and CTA
- Benefits grid (earn money, flexible schedule, reach students globally, etc.)
- How it works steps (Apply > Get Approved > Create Courses > Earn)
- Requirements section
- Application form (for logged-in users) that submits to `instructor_applications` table
- For non-logged-in users: prompt to register/login first
- Form fields: name, email, phone, expertise area, years of experience, qualification, university, bio, LinkedIn URL, sample video URL, motivation text

### 5. Update Admin ApprovalsTab to read from `instructor_applications`

Modify `ApprovalsTab.tsx` to:
- Query `instructor_applications` table instead of inferring from `user_roles`
- Show all application details (expertise, qualification, bio, motivation, LinkedIn, etc.)
- On approve: insert `instructor` role into `user_roles` + update application status
- On reject: update application status + optionally add admin notes
- Add a detail view/modal showing full application

### 6. Add routes in App.tsx

Add explicit routes for `/about`, `/contact`, `/privacy`, `/terms`, `/become-instructor` before the CMS catch-all `/:slug` route.

### Files to create/modify

| File | Action |
|------|--------|
| `supabase/migrations/` | New migration for `instructor_applications` table |
| `src/components/layout/Footer.tsx` | Hide categories column on mobile |
| `src/pages/static/AboutPage.tsx` | Create |
| `src/pages/static/ContactPage.tsx` | Create |
| `src/pages/static/PrivacyPage.tsx` | Create |
| `src/pages/static/TermsPage.tsx` | Create |
| `src/pages/static/BecomeInstructor.tsx` | Create with application form |
| `src/pages/admin/instructor-management/ApprovalsTab.tsx` | Rewrite to use `instructor_applications` |
| `src/App.tsx` | Add 5 new routes |

### Technical details

- The `instructor_applications` table uses RLS: users can insert their own applications and view their own status; admins/super_admins can read/update all.
- The approve flow: admin clicks approve -> inserts `user_roles` row with `instructor` role -> updates application `status` to `approved`.
- The reject flow: updates application `status` to `rejected` with optional `admin_notes`.
- Contact form will use `mailto:` or a simple toast confirmation (no backend email needed immediately).
- All static pages include SEOHead for meta tags.

