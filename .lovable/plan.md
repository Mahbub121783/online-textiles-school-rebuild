

## Plan: Advanced In-App Notification System

### Overview
Build a full notification infrastructure with a `notifications` database table, real-time subscriptions, a notification bell with dropdown in all three portals (Admin, Instructor, Student), a dedicated notifications page, and automatic notification triggers for key platform events.

### 1. Database Migration

**New table: `notifications`**
```sql
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,           -- 'course_published', 'lesson_locked', 'result_published', 'result_recalculated', 'material_uploaded', 'qa_answered', 'assignment_graded', 'quiz_graded', 'enrollment', 'announcement', 'system'
  title text NOT NULL,
  message text NOT NULL,
  link text,                    -- clickable destination path e.g. '/courses/slug', '/quiz/id'
  is_read boolean DEFAULT false,
  metadata jsonb DEFAULT '{}'::jsonb,  -- extra context (course_id, quiz_id, etc.)
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_notifications_user_read ON public.notifications (user_id, is_read, created_at DESC);

-- Users see own notifications
CREATE POLICY "Users view own notifications" ON public.notifications
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Users can mark own as read
CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- Admins/instructors/system can insert
CREATE POLICY "Authorized insert notifications" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'admin') OR
    has_role(auth.uid(), 'super_admin') OR
    has_role(auth.uid(), 'instructor') OR
    auth.uid() = user_id
  );

-- Admins can delete
CREATE POLICY "Admins delete notifications" ON public.notifications
  FOR DELETE TO authenticated USING (
    has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin')
  );
```

### 2. New Hook: `src/hooks/useNotifications.ts`

- Fetch notifications for current user via React Query (`queryKey: ['notifications']`)
- Subscribe to Supabase Realtime on `notifications` table filtered by `user_id`
- Expose: `notifications`, `unreadCount`, `markAsRead(id)`, `markAllRead()`, `deleteNotification(id)`
- Auto-invalidate query on realtime insert

### 3. New Component: `src/components/layout/NotificationBell.tsx`

- Bell icon with unread count badge (red dot/number)
- Click opens a dropdown/popover showing latest 10 notifications
- Each notification: icon by type, title, relative time, unread indicator
- Click on notification: mark as read + navigate to `notification.link`
- "Mark all as read" button at top
- "View all" link at bottom goes to `/dashboard/notifications` (or `/admin/notifications`, `/instructor/notifications`)

### 4. New Page: `src/pages/dashboard/NotificationsPage.tsx`

Full notification center with:
- Filter tabs: All / Unread / by type
- Notification cards with icon, title, message, timestamp, read status
- Click navigates to destination
- Bulk "Mark all read" and "Clear all" actions
- Pagination or infinite scroll

### 5. Integration Points

**Add NotificationBell to:**
- `Header.tsx` — next to cart icon (for logged-in users on public pages)
- `DashboardLayout.tsx` header bar
- `InstructorLayout.tsx` header bar  
- `AdminLayout.tsx` header bar

**Add route:**
- `/dashboard/notifications` in DashboardLayout routes
- `/instructor/notifications` in InstructorLayout routes (same component)
- `/admin/notifications` in AdminLayout routes (same component)

**Add to sidebars:**
- `DashboardSidebar.tsx` — "Notifications" nav item with Bell icon + badge
- `InstructorSidebar.tsx` — same
- `AdminSidebar.tsx` — same in bottom items

### 6. Notification Helper: `src/lib/notifications.ts`

Utility function to create notifications from anywhere in the app:
```typescript
export async function createNotification(params: {
  userId: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  metadata?: Record<string, any>;
})
```

**Bulk variant** for broadcasting to multiple users (e.g., all enrolled students):
```typescript
export async function broadcastNotification(params: {
  userIds: string[];
  type: string;
  title: string;
  message: string;
  link?: string;
})
```

### 7. Auto-Trigger Notifications (Integrated into existing flows)

Add notification creation calls into existing mutation handlers across the app:

| Event | Recipients | Type | Link |
|-------|-----------|------|------|
| Course published | All users with 'student' role | `course_published` | `/courses/{slug}` |
| Lesson status changed to locked | Enrolled students | `lesson_locked` | `/learn/{courseSlug}/{lessonId}` |
| Quiz graded / result published | Student | `result_published` | `/quiz/{quizId}` |
| Gradebook recalculated | Student | `result_recalculated` | `/dashboard/quizzes` |
| Material uploaded to lesson | Enrolled students | `material_uploaded` | `/learn/{courseSlug}/{lessonId}` |
| Assignment graded | Student | `assignment_graded` | `/assignment/{assignmentId}` |
| New enrollment | Instructor | `enrollment` | `/instructor/students` |
| Admin announcement (via CommunicationsTab) | Target recipients | `announcement` | configurable |

### 8. Realtime Integration

Update `useRealtime.ts` to add notification table subscriptions in each realtime hook (admin, instructor, student) to invalidate `['notifications']` query key.

### 9. Files to Create/Edit

| Action | File |
|--------|------|
| Migration | SQL — `notifications` table + RLS + index |
| Create | `src/hooks/useNotifications.ts` |
| Create | `src/components/layout/NotificationBell.tsx` |
| Create | `src/pages/dashboard/NotificationsPage.tsx` |
| Create | `src/lib/notifications.ts` |
| Edit | `src/components/layout/Header.tsx` — add bell |
| Edit | `src/pages/dashboard/DashboardLayout.tsx` — add bell + route |
| Edit | `src/pages/instructor/InstructorLayout.tsx` — add bell + route |
| Edit | `src/pages/admin/AdminLayout.tsx` — add bell + route |
| Edit | `src/components/layout/DashboardSidebar.tsx` — add nav item |
| Edit | `src/components/layout/InstructorSidebar.tsx` — add nav item |
| Edit | `src/components/layout/AdminSidebar.tsx` — add nav item |
| Edit | `src/hooks/useRealtime.ts` — add notifications invalidation |
| Edit | `src/App.tsx` — add notification routes |
| Edit | `src/pages/admin/instructor-management/CommunicationsTab.tsx` — wire to real notifications |

### 10. Implementation Sequence
1. Run migration (create `notifications` table)
2. Create `notifications.ts` helper + `useNotifications.ts` hook
3. Create `NotificationBell.tsx` component
4. Create `NotificationsPage.tsx`
5. Integrate bell into all layouts and header
6. Add routes and sidebar items
7. Update realtime hooks
8. Wire CommunicationsTab to insert real notifications

