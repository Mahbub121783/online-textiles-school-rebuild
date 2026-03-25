

# Phase 5: Admin Control Panel

## Overview
Build a full admin panel at `/admin` with sidebar navigation, restricted to users with `admin` or `super_admin` roles. Includes user management, course approval, hero slide editor, site settings, and analytics.

---

## 1. Database Changes

**New tables: `admin_activity_log`**
- `id` (uuid, PK), `admin_id` (uuid), `action` (text), `target_type` (text), `target_id` (text), `details` (jsonb), `created_at` (timestamptz)
- RLS: admins/super_admins only

**New RLS policies needed:**
- `user_roles`: admins need UPDATE on referral_rewards (to approve/credit referrals)
- `wallets`: admins need INSERT policy (currently missing — needed for admin wallet operations)

---

## 2. Admin Layout & Sidebar

**`src/pages/admin/AdminLayout.tsx`** — Same pattern as InstructorLayout: SidebarProvider, role check for `admin`/`super_admin`, redirect if unauthorized.

**`src/components/layout/AdminSidebar.tsx`** — Navigation items:
- Dashboard (analytics overview)
- Users (management)
- Courses (approval workflow)
- Hero Slides (editor)
- Site Settings
- Activity Log

---

## 3. Admin Pages

### Dashboard (`/admin`) — `AdminDashboard.tsx`
- Stats cards: total users, active courses, total revenue, enrollments this month
- Charts: enrollment trend (last 30 days), revenue by month
- Recent activity feed from `admin_activity_log`

### User Management (`/admin/users`) — `AdminUsers.tsx`
- Searchable/filterable table of all users (from `user_profiles` + `user_roles`)
- Actions per user: assign/remove roles, toggle `is_active`, view profile details
- Role assignment uses `user_roles` table (add/remove rows)
- Filter by role, active status, search by name/email

### Course Approval (`/admin/courses`) — `AdminCourses.tsx`
- Table of courses filtered by `review_status` (draft/pending/approved/rejected)
- Tab filters: Pending Review | Approved | Rejected | All
- Actions: Approve (sets `review_status='approved'`, `is_published=true`), Reject (with reason in `rejection_reason`), View details
- Status badges with color coding

### Hero Slide Editor (`/admin/hero-slides`) — `AdminHeroSlides.tsx`
- List of all slides from `hero_slides` table with drag-to-reorder (sort_order)
- Create/Edit form: title, subtitle, image_url, cta_text, cta_link, secondary CTA, countdown_target, is_active toggle
- Delete slide capability
- Preview of each slide inline

### Site Settings (`/admin/settings`) — `AdminSettings.tsx`
- Key-value editor for `site_settings` table
- Pre-populated keys: site_name, site_description, contact_email, contact_phone, social links, maintenance_mode
- Form-based editing with save functionality

### Activity Log (`/admin/activity`) — `AdminActivity.tsx`
- Paginated table from `admin_activity_log`
- Columns: admin name, action, target, timestamp, details

---

## 4. Routing & Navigation Updates

**`src/App.tsx`** — Add nested `/admin` routes:
```
/admin → AdminDashboard
/admin/users → AdminUsers
/admin/courses → AdminCourses
/admin/hero-slides → AdminHeroSlides
/admin/settings → AdminSettings
/admin/activity → AdminActivity
```

**`src/components/layout/Header.tsx`** — Add "Admin" link visible to admin/super_admin roles (similar to existing Instructor link).

---

## 5. Files to Create/Modify

**New files (~8):**
- `src/pages/admin/AdminLayout.tsx`
- `src/pages/admin/AdminDashboard.tsx`
- `src/pages/admin/AdminUsers.tsx`
- `src/pages/admin/AdminCourses.tsx`
- `src/pages/admin/AdminHeroSlides.tsx`
- `src/pages/admin/AdminSettings.tsx`
- `src/pages/admin/AdminActivity.tsx`
- `src/components/layout/AdminSidebar.tsx`

**Modified files:**
- `src/App.tsx` — admin routes
- `src/components/layout/Header.tsx` — admin nav link
- Migration for `admin_activity_log` table

---

## Technical Notes
- All admin pages protected by role check in AdminLayout (admin/super_admin only)
- User management queries `user_profiles` joined with `user_roles` via separate queries
- Course approval updates `review_status` and optionally `is_published`
- Hero slide editor uses `hero_slides` table already in the schema
- Analytics use aggregate Supabase queries (count, sum) on existing tables

