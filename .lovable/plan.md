

## Plan: Admin Order Management + Student Order Tracking + Auto-Fulfillment

### Problems Identified

1. **No Admin Orders page**: There is no dedicated "Orders" menu/page in the admin panel where admins can see all orders, approve/reject manual payments, and view order details (items, user info, transaction ID).
2. **No Student Orders page**: Students have no "My Orders" page showing pending/completed orders. They only see invoices.
3. **No order approval flow**: When a manual payment order is placed (pending status), there is no admin mechanism to approve it, which should trigger enrollment creation, invoice update, and instructor revenue credit.
4. **No notifications**: No notifications are sent when orders are placed or approved/rejected.
5. **Orders data not flowing to Payment Dashboard**: The dashboard shows orders but has no approve/reject actions.

### Changes

#### 1. Create `src/pages/admin/AdminOrders.tsx` (New File)
Full order management page with:
- Summary cards: Total Orders, Pending, Completed, Rejected
- Filterable/searchable order table with: Order ID (short), Customer name, Items (course/ebook names), Payment method, Transaction ID, Sender number, Amount, Status, Date
- Click on order row opens a detail dialog showing: full user details (name, email, phone, district from invoice), all order items with names, payment proof (method, TxID, sender number)
- **Approve** button: updates order status to `completed`, updates invoice to `paid`, creates enrollments for courses, credits instructor revenue, sends approval notification to user
- **Reject** button (with reason): updates order to `rejected`, updates invoice to `failed`, sends rejection notification to user

#### 2. Add Orders to Admin Sidebar (`AdminSidebar.tsx`)
- Add "Orders" menu item under Payment collapsible submenu with `ShoppingCart` icon, URL `/admin/orders`

#### 3. Add Route in `App.tsx`
- Add `<Route path="orders" element={<AdminOrders />} />` inside admin routes

#### 4. Create `src/pages/dashboard/OrdersPage.tsx` (New File)
Student-facing "My Orders" page showing:
- All orders with status badges (pending/completed/rejected)
- Order items (course/ebook names)
- Payment method, transaction ID
- Pending notice: "Your order is being verified by admin"
- Completed: link to access course/ebook

#### 5. Add Orders to Student Sidebar (`DashboardSidebar.tsx`)
- Add "My Orders" nav item with `ShoppingCart` icon at `/dashboard/orders`

#### 6. Add Student Orders Route in `App.tsx`
- Add `<Route path="orders" element={<OrdersPage />} />` inside dashboard routes

#### 7. Update Checkout (`Checkout.tsx`)
- After placing a manual payment order, insert a notification to the user: "Order placed, pending verification"
- Insert admin notification: "New order received from [user], requires verification"

#### 8. Fix order approval logic (in AdminOrders)
- On approve: create enrollments for course items, update order + invoice status, credit instructor revenue share, send notification
- On reject: update order + invoice, send rejection notification with reason

### Technical Details

- **Order items join**: The admin orders page will join `orders` -> `order_items` -> `courses`/`ebooks` to show item names
- **Invoice data for user details**: Join `invoices` table to get billing name, email, phone, district
- **Notifications**: Use direct insert into `notifications` table for both admin and user notifications
- **No DB migration needed**: All tables exist (`orders`, `order_items`, `invoices`, `enrollments`, `notifications`, `courses`, `ebooks`)
- **Sender number**: Currently not stored on orders. Will store it in `payment_reference` field as `senderNumber|transactionId` format, or add it to order metadata. Better approach: store sender number in the invoice's existing `billing_phone` field (already captured in checkout form).

### Files to Create/Edit

| Action | File | Purpose |
|--------|------|---------|
| Create | `src/pages/admin/AdminOrders.tsx` | Full admin order management with approve/reject |
| Create | `src/pages/dashboard/OrdersPage.tsx` | Student order tracking page |
| Edit | `src/components/layout/AdminSidebar.tsx` | Add Orders to Payment submenu |
| Edit | `src/components/layout/DashboardSidebar.tsx` | Add My Orders nav item |
| Edit | `src/App.tsx` | Add routes for both pages |
| Edit | `src/pages/cart/Checkout.tsx` | Add notifications on order creation |

