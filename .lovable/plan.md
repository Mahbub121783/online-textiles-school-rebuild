

## Root Cause Analysis

**The `order_items` table has 0 rows across the entire database.** This is the single root cause of all visible symptoms:

1. "My Courses" / "My eBooks" show empty -- they depend on `enrollments` (which were never created because admin approval reads empty `order_items`)
2. "My Orders" shows orders but no item names -- the `order_items` join returns `[]`
3. Dashboard stats show 0 courses -- `useEnrollments()` returns nothing
4. Invoice PDFs show "No items" -- they join on `order_items`
5. Re-purchase prevention doesn't work -- it queries `order_items` which is empty

**Why order_items is empty:** In `Checkout.tsx` line 211, the insert result error is **silently discarded**:
```typescript
await supabase.from('order_items').insert(orderItems);
// ^ error not checked!
```

The RLS policy for `order_items` INSERT uses a subquery: `EXISTS (SELECT 1 FROM orders o WHERE o.id = order_items.order_id AND o.user_id = auth.uid())`. This should work since the order was just inserted. However, the error is never checked, so if it fails for any reason (type mismatch, constraint, etc.), the checkout still "succeeds" from the user's perspective.

**Secondary issue:** Admin notification insert also silently fails because students can only insert notifications where `user_id = auth.uid()`, but the code tries to insert for admin user IDs.

---

## Plan

### 1. Fix Checkout.tsx -- Capture all insert errors (Critical)
- Add error checking for `order_items` insert (destructure and throw on error)
- Add error checking for `invoices` insert
- Add error checking for `coupon_usages` insert
- Fix admin notification: use a security-definer function or insert self-notification only (admins will see orders via the admin panel)
- Wrap the entire checkout in a try/catch that rolls back (deletes the order) on failure

### 2. DB Migration -- Create edge function for order creation (Robust approach)
Create a security-definer edge function `create-order` that handles the entire order creation atomically:
- Inserts order, order_items, invoice in a single transaction
- This avoids RLS timing issues entirely
- Returns the order ID on success

**Alternative simpler approach:** Since RLS policies look correct, just add proper error handling and debug the actual error. The simpler fix is to:
- Add `{ error }` destructuring to every insert
- Log and throw on errors
- This will reveal the actual RLS/constraint error

### 3. Fix admin notifications from student context
- Create a DB migration adding a security-definer function `notify_admins` that inserts notifications for all admin users
- Or: simply remove admin notification from checkout (admins see new orders in the admin panel via realtime)

### 4. Auto-match broken historical orders
- Write a one-time data repair script that:
  - Looks at each order's `total` amount and `created_at` timestamp
  - Matches against course/ebook prices to infer what was purchased
  - Inserts the missing `order_items` rows
  - For completed orders, creates missing `enrollments`

### 5. Fix AdminOrders approval to also handle super_admin role for order_items SELECT
- The `order_items` SELECT policy only allows `has_role(auth.uid(), 'admin')` -- add `super_admin` too

### Files to modify

| Action | File | Purpose |
|--------|------|---------|
| Edit | `src/pages/cart/Checkout.tsx` | Add error handling for all inserts; fix notification logic |
| Migration | SQL | Add `notify_admins()` security-definer function; fix `order_items` SELECT policy to include `super_admin` |
| Script | One-time data repair | Auto-match and insert missing `order_items` + `enrollments` for existing completed orders |
| Edit | `src/pages/admin/AdminOrders.tsx` | Ensure approval flow creates enrollments for ebook items too (currently only courses) |

### Technical details

The checkout insert chain will become:
```typescript
const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
if (itemsError) throw new Error(`Failed to save order items: ${itemsError.message}`);
```

For data repair, the script will match order totals to course/ebook prices and insert the inferred items. Since there are only 4 orders and known prices, the matching is deterministic.

