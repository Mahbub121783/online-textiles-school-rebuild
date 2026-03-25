

## Plan: Payment System Overhaul -- Date Filters, Send Money Options, Instructor Integration, Real Accounting

### Overview
Four interconnected improvements: (1) date range filters + CSV export on Payment Dashboard, (2) bKash/Nagad/Rocket send-money (personal number) options alongside merchant, (3) connect instructor withdrawal requests to the Payment and Financials systems, (4) proper debit/credit accounting with revenue share auto-calculation on every completed order.

### 1. Payment Dashboard -- Date Range Filters & CSV Export

**File: `src/pages/admin/payment/PaymentDashboardTab.tsx`**
- Add `startDate` and `endDate` state with date pickers (Popover + Calendar)
- Filter orders query by `created_at` range when dates are set
- Add "Export CSV" button that converts filtered orders to CSV and triggers browser download
- Metric cards recalculate based on filtered date range
- CSV columns: Order ID, Customer, Amount, Payment Method, Status, Date

### 2. Payment Settings -- Send Money / Personal Number Options

**File: `src/pages/admin/payment/PaymentSettingsTab.tsx`**
- For bKash, Nagad, Rocket: add a second mode toggle "Merchant" vs "Send Money/Payment"
- Send Money mode fields: just Phone Number + Account Type (Personal/Agent)
- This mode is for manual payment where customers send money to a number
- Store `payment_mode: 'merchant' | 'send_money'` in the credentials JSON
- When send_money mode is active, show the number prominently in checkout

**File: `src/pages/cart/Checkout.tsx`**
- Query `payment_gateways` table to get active gateways
- Dynamically render payment options based on what's enabled
- For send_money gateways: show the number and instructions ("Send ৳X to 01XXXXXXXXX via bKash Send Money, then enter Transaction ID")
- Add a Transaction ID input field for manual verification
- Store `payment_method` as the actual gateway name (e.g., `bkash_send_money`)

### 3. Instructor Withdrawal & Payment Integration

**File: `src/pages/instructor/InstructorWallet.tsx`**
- Replace the placeholder "Request Withdrawal" button with a real form
- Dialog: Amount input (max = wallet balance), preferred method dropdown (bKash/Nagad/Rocket/Bank)
- On submit: insert a `wallet_transactions` record with `type: 'withdrawal_request'`
- Show pending withdrawal requests in a small table below

**File: `src/pages/admin/instructor-management/FinancialsTab.tsx`**
- Add "Approve" and "Reject" action buttons on each withdrawal queue row
- Approve: calls `debit_wallet` RPC to deduct from instructor wallet, updates transaction type to `debit`, shows toast
- Reject: updates transaction description to "Rejected: [reason]", removes from queue
- Link "View in Payment Dashboard" to `/admin/payment/dashboard` with user filter pre-selected

**File: `src/pages/admin/payment/PaymentDashboardTab.tsx`**
- Add "Instructor Payouts" section showing instructor-specific wallet debits
- When selecting an instructor in the user filter, show their: revenue share %, total earned, total withdrawn, pending withdrawals

### 4. Real Accounting -- Revenue Share Auto-Calculation

**File: `supabase/functions/process-payment/index.ts`** (update)
- After marking order as completed and creating enrollments, calculate instructor revenue share:
  - For each course item: get `revenue_share_pct` from course (or fallback to `global_instructor_share` from `site_settings`)
  - Credit instructor wallet: `credit_wallet(instructor_id, item_price * share_pct / 100, "Revenue from order X")`
  - This makes instructor earnings automatic on every completed payment

**File: `src/pages/cart/Checkout.tsx`** (update wallet payment path)
- After wallet payment completes, also calculate and credit instructor revenue share (same logic as edge function)
- Use `supabase.rpc('credit_wallet', ...)` for each course instructor

**File: `src/pages/admin/payment/PaymentDashboardTab.tsx`** (accounting summary)
- Add a new "Financial Summary" card showing:
  - Total Revenue (all completed orders)
  - Platform Revenue (total - instructor shares)
  - Instructor Payouts (total debits to instructors)
  - Refunds Issued
  - Net Platform Profit = Platform Revenue - Refunds
- These calculations come from `orders` (completed) + `wallet_transactions` (credits/debits)

### Files to Create
None -- all changes are to existing files.

### Files to Modify
1. `src/pages/admin/payment/PaymentDashboardTab.tsx` -- date filters, CSV export, instructor payouts section, financial summary
2. `src/pages/admin/payment/PaymentSettingsTab.tsx` -- send money mode for bKash/Nagad/Rocket
3. `src/pages/cart/Checkout.tsx` -- dynamic gateway rendering, send money flow, instructor revenue share on wallet pay
4. `src/pages/instructor/InstructorWallet.tsx` -- real withdrawal request form
5. `src/pages/admin/instructor-management/FinancialsTab.tsx` -- approve/reject withdrawal actions
6. `supabase/functions/process-payment/index.ts` -- auto-credit instructor revenue share on payment completion

### Database Changes
None -- existing tables (`payment_gateways`, `wallet_transactions`, `wallets`, `orders`, `courses`) already support all needed fields. The `credentials` JSONB column in `payment_gateways` will store the new `payment_mode` and `phone_number` fields.

### Technical Details
- Date filtering uses `date-fns` format with Shadcn Calendar + Popover
- CSV export uses client-side Blob creation + `URL.createObjectURL` for download
- Revenue share calculation: `item_price * (course.revenue_share_pct || global_share) / 100`
- Withdrawal flow: instructor creates `withdrawal_request` type transaction -> admin approves -> `debit_wallet` RPC called -> transaction updated
- All wallet operations use existing `credit_wallet` and `debit_wallet` RPCs for atomic balance updates
- Checkout dynamically reads `payment_gateways` where `is_active = true` to show available methods

