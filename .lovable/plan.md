

## Plan: Add "Instructor Management" to Admin Dashboard

### Overview
Add a new "Instructor Management" menu item to the admin sidebar with 4 sub-tabs (Approvals, Financials, Access Board, Communications), following the same URL-param routing pattern used by the CMS module.

### Architecture
- Route: `/admin/instructors` (default: approvals), `/admin/instructors/:tab`
- Same pattern as `AdminCourses.tsx` -- a shell component that renders the active tab based on URL param
- Sidebar gets a new nav item between Users and CMS

### Files to Create

**1. `src/pages/admin/AdminInstructors.tsx`** -- Shell with tab routing
- Maps tab param to 4 components: approvals (default), financials, access-board, communications

**2. `src/pages/admin/instructor-management/ApprovalsTab.tsx`**
- Queries `user_roles` + `user_profiles` for users with pending instructor applications (or role = 'instructor' + is_active filtering)
- Soft Slate (#E9ECEF) background, bento-style table
- Columns: Applicant Name, Field of Expertise (from `occupation` or `current_job`), Applied Date, Status
- Ghost buttons: green "Approve & Email" (assigns instructor role, shows toast), terracotta "Reject"
- Uses existing `user_roles` table and `has_role` function

**3. `src/pages/admin/instructor-management/FinancialsTab.tsx`**
- Top 3 metric cards: Global Platform Profit %, Pending Withdrawals, Total Payouts
- Two-column revenue split: global share input (reads/writes `site_settings` key `global_instructor_share`), individual override list
- Withdrawal queue table from `wallet_transactions` where type = 'withdrawal_request'
- Bonus/Gift widget: dropdown to pick instructor, amount, reason -- calls `credit_wallet` RPC

**4. `src/pages/admin/instructor-management/AccessBoardTab.tsx`**
- Table of approved instructors with: Name, Active Courses count, Total Revenue, Access Controls dropdown
- Dropdown actions: Suspend Account (toggle `is_active`), Reset Password (triggers Supabase auth admin), Revoke Course Access

**5. `src/pages/admin/instructor-management/CommunicationsTab.tsx`**
- Top: Notification form -- recipient target dropdown, subject, rich text area, send method toggle
- Bottom: Course Marks Sender -- course dropdown, student roll/email, grade input, "Dispatch Official Mark" button

### Files to Modify

**6. `src/components/layout/AdminSidebar.tsx`**
- Add "Instructor Management" item with `UserCog` icon at `/admin/instructors` between Users and CMS

**7. `src/App.tsx`**
- Add routes: `<Route path="instructors" element={<AdminInstructors />} />` and `<Route path="instructors/:tab" element={<AdminInstructors />} />`

### Database
- No new tables needed. Uses existing: `user_profiles`, `user_roles`, `courses`, `wallets`, `wallet_transactions`, `site_settings`, `enrollments`
- May need a new `site_settings` row for `global_instructor_share` (insert via data tool, not migration)

### Technical Details
- All tabs use React Query for real-time data fetching
- Tab switching is instant (URL param change, no page reload)
- Terracotta accent color: `hsl(var(--accent))` already defined in CSS
- Soft Slate background: `bg-secondary` maps to #E9ECEF
- Toast notifications via existing `useToast` hook
- Approve action: inserts `instructor` role into `user_roles`, updates `user_profiles.is_active`
- Bonus action: calls `supabase.rpc('credit_wallet', ...)` existing function

