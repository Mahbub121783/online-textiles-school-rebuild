

# Phase 2: Student Dashboard, Lesson Player, eBook Reader, Wallet System

## Overview
Add enrollment tracking, a video lesson player, an eBook reader page, and a wallet/transaction system. This requires new database tables, updated pages, and new routes.

---

## 1. Database Migration (New Tables)

**`enrollments`** — tracks which users enrolled in which courses
- `id` (uuid, PK), `user_id` (uuid, NOT NULL), `course_id` (uuid, NOT NULL), `enrolled_at` (timestamptz), `progress_pct` (integer, default 0), `completed_at` (timestamptz), `payment_id` (uuid)
- RLS: users see own enrollments; admins see all

**`lesson_progress`** — tracks per-lesson completion
- `id` (uuid, PK), `user_id` (uuid), `lesson_id` (uuid), `completed` (boolean, default false), `last_position_seconds` (integer, default 0), `completed_at` (timestamptz)
- RLS: users manage own progress

**`ebooks`** — eBook catalog
- `id` (uuid, PK), `title`, `slug`, `author`, `description`, `cover_url`, `file_url`, `price` (numeric), `discount_price`, `category_id` (integer), `page_count`, `is_published` (boolean), `created_at`
- RLS: anyone can view published; admins/instructors manage

**`wallets`** — one wallet per user
- `id` (uuid, PK), `user_id` (uuid, unique), `balance` (numeric, default 0), `updated_at`
- RLS: users see own wallet

**`wallet_transactions`** — credit/debit log
- `id` (uuid, PK), `wallet_id` (uuid), `amount` (numeric), `type` (text: credit/debit), `description` (text), `reference_id` (text), `created_at`
- RLS: users see own transactions

**`orders`** — purchase records
- `id` (uuid, PK), `user_id` (uuid), `total` (numeric), `status` (text: pending/completed/refunded), `payment_method` (text), `created_at`

**`order_items`** — line items
- `id` (uuid, PK), `order_id` (uuid), `item_type` (text: course/ebook), `item_id` (uuid), `price` (numeric)

Update `handle_new_user()` trigger to also create a wallet row with balance 0.

---

## 2. Student Dashboard (`/dashboard`)

Replace the basic `/profile` page with a full sidebar-based dashboard layout using the Shadcn Sidebar component.

**Sidebar navigation items:**
- Overview (stats cards: enrolled courses, completion rate, wallet balance, certificates)
- My Courses (grid of enrolled course cards with progress bars)
- My eBooks (purchased eBook list)
- Wallet (balance display, transaction history table, top-up placeholder)
- Profile Settings (edit name, phone, avatar, district, etc.)

**Dashboard layout:** `SidebarProvider` + `AppSidebar` + main content area. Mobile: sidebar collapses to icon strip + bottom nav remains.

---

## 3. Lesson Player Page (`/learn/:courseSlug/:lessonId`)

- Left panel: video player (YouTube/Vimeo embed via `video_url` + `video_platform`), lesson title, description, instructor notes, resource download link
- Right sidebar (collapsible): course curriculum accordion showing all sections/lessons with completion checkmarks, current lesson highlighted
- Bottom bar: Previous/Next lesson navigation, "Mark as Complete" button
- Progress auto-saves `last_position_seconds` and updates `lesson_progress`
- On completing all lessons, update `enrollments.progress_pct` to 100 and set `completed_at`

---

## 4. eBook Catalog & Reader

**eBook Catalog (`/ebooks`):** Grid layout similar to course catalog with category filters, search, price display. Cards link to `/ebooks/:slug`.

**eBook Detail (`/ebooks/:slug`):** Cover image, title, author, description, price, "Add to Cart" / "Read Now" (if purchased). For purchased eBooks, embed a PDF viewer using `<iframe>` or `react-pdf` (keeping it simple with iframe for now).

---

## 5. Wallet System

**Wallet page in dashboard:**
- Balance card at top
- Transaction history table (date, description, type badge, amount with +/- coloring)
- "Add Funds" button (placeholder for Phase 2 payments — shows a toast saying "Coming soon")

**Wallet integration with checkout:**
- On successful order completion, create enrollment records, debit wallet or record payment, create wallet_transaction entries

---

## 6. Routing Updates

New routes in `App.tsx`:
- `/dashboard` — Student dashboard (redirects to `/dashboard/courses`)
- `/dashboard/courses` — My enrolled courses
- `/dashboard/ebooks` — My purchased eBooks
- `/dashboard/wallet` — Wallet & transactions
- `/dashboard/settings` — Profile settings
- `/learn/:courseSlug/:lessonId` — Lesson player
- `/ebooks` — eBook catalog
- `/ebooks/:slug` — eBook detail

Update `/profile` to redirect to `/dashboard`.

---

## 7. Files to Create/Modify

**New files (~12):**
- `src/components/layout/DashboardSidebar.tsx` — sidebar nav
- `src/pages/dashboard/DashboardLayout.tsx` — layout wrapper
- `src/pages/dashboard/DashboardOverview.tsx`
- `src/pages/dashboard/MyCourses.tsx`
- `src/pages/dashboard/MyEbooks.tsx`
- `src/pages/dashboard/WalletPage.tsx`
- `src/pages/dashboard/SettingsPage.tsx`
- `src/pages/learn/LessonPlayer.tsx`
- `src/pages/ebooks/EbookCatalog.tsx`
- `src/pages/ebooks/EbookDetail.tsx`
- `src/hooks/useEnrollments.ts` — query hooks for enrollments/progress

**Modified files:**
- `src/App.tsx` — add new routes
- `src/pages/Profile.tsx` — redirect to `/dashboard`
- `src/stores/cartStore.ts` — support ebook items
- `src/components/layout/Header.tsx` — add eBooks nav link
- `src/components/layout/BottomNav.tsx` — update profile link to dashboard

---

## Technical Notes

- All dashboard pages are protected routes (redirect to login if not authenticated)
- Enrollment data fetched via `@tanstack/react-query` with Supabase queries
- Lesson player uses YouTube/Vimeo iframe embeds based on `video_platform` field
- Wallet balance updates use Supabase RPC or direct table updates with RLS
- The `handle_new_user()` trigger will be updated to auto-create a wallet entry

