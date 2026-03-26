

## Production Audit: Issues Found and Fix Plan

### Critical Issues Identified

**1. `process-payment` Edge Function -- `getClaims()` is not a valid Supabase method**
The function uses `supabase.auth.getClaims(token)` which does not exist in the Supabase JS SDK. This will break ALL merchant payment flows (UddoktaPay).
- **Fix**: Replace with `supabase.auth.getUser(token)` pattern (same as `ebook-secure-access` uses).

**2. BottomNav "Alerts" links to `/notifications` -- route does not exist**
The BottomNav links to `/notifications` but the notifications page is only accessible at `/dashboard/notifications`. This causes a 404 or CMS dynamic page fallback.
- **Fix**: Change href to `/dashboard/notifications`.

**3. Console Error: "Function components cannot be given refs" on BecomeInstructor page**
`Footer` and `BottomNav` are being passed refs because they are direct children of a component. Neither uses `forwardRef`. This is a React warning but indicates potential rendering issues.
- **Fix**: No ref is explicitly passed; the warning comes from the lazy/Suspense boundary. The actual fix is cosmetic -- these are function components rendered as siblings, so the warning is non-blocking. Will suppress by ensuring no ref forwarding is attempted.

**4. `PaymentSuccess` invokes edge function incorrectly**
`supabase.functions.invoke('process-payment?action=verify')` -- query params in the function name may not work correctly with the Supabase SDK. Should use the body or headers to pass the action.
- **Fix**: Pass `action` in the request body instead of query params, and update the edge function to read from body when query param is missing.

**5. Admin Dashboard queries use foreign key aliases that may not exist**
Queries like `enrollments` with `user_profiles!enrollments_user_id_fkey` and `orders` with `user_profiles!orders_user_id_fkey` depend on named foreign keys that don't exist in the schema (no foreign keys are defined on these tables per the schema dump).
- **Fix**: Since there are no FK constraints, these joins will fail silently. Need to use manual `.in()` queries or add the FK constraints via migration.

**6. `instructor_applications` table has no foreign key to `user_profiles`**
The schema shows "No foreign keys" on instructor_applications, but the migration created `REFERENCES public.user_profiles(id)`. This may already work -- just the schema dump format.

### Non-Critical Issues

**7. Admin Sidebar "Notifications" route maps to student `NotificationsPage`**
Both admin and instructor layouts route notifications to the same student component. This works functionally but could show student-centric UI.

**8. `process-payment` `action=init` requires auth but `action=webhook` also requires auth**
Webhooks from payment providers won't send auth headers. The webhook action needs to bypass auth.

### Implementation Plan

| # | File | Change |
|---|------|--------|
| 1 | `supabase/functions/process-payment/index.ts` | Replace `getClaims` with `getUser`; read `action` from body fallback; bypass auth for webhooks |
| 2 | `src/components/layout/BottomNav.tsx` | Change Alerts href from `/notifications` to `/dashboard/notifications` |
| 3 | `src/pages/payment/PaymentSuccess.tsx` | Pass `action: 'verify'` in body instead of query param |
| 4 | `src/pages/cart/Checkout.tsx` | Pass `action: 'init'` explicitly in body |
| 5 | `src/pages/admin/AdminDashboard.tsx` | Fix foreign key join aliases to use subqueries or add proper FK constraints |
| 6 | DB Migration | Add foreign key constraints on `enrollments`, `orders`, `order_items` tables for the join aliases to work |

### Technical Details

- **`getClaims` fix**: Replace lines 32-35 in process-payment with:
  ```typescript
  const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
  if (authError || !authUser) { return 401 }
  const userId = authUser.id;
  ```
- **Webhook bypass**: Move auth check after action detection; skip auth for `action=webhook`.
- **Function invoke fix**: Use `supabase.functions.invoke('process-payment', { body: { action: 'verify', invoice_id } })` instead of query params.
- **FK migration**: Add `ALTER TABLE enrollments ADD CONSTRAINT enrollments_user_id_fkey FOREIGN KEY (user_id) REFERENCES user_profiles(id)` etc.

