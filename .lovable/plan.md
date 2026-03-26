

## Plan: Fix Checkout Payment Flow + Wallet Top-Up & Withdrawal System

### Problem Analysis
1. **Checkout**: When "Manual Payment" is selected, no payment instructions (bKash/Nagad/Rocket numbers, SSLCommerz) appear. The current code only shows instructions for `_send_money` methods and `bank`, but when no gateways are configured, it falls back to a blank "Manual Payment" with no details.
2. **Wallet**: Student wallet has a dummy "Add Funds" button (shows "Coming Soon"). No actual top-up request flow exists. No withdrawal option for students.
3. **Admin**: No way to see/approve wallet top-up requests.

### Implementation Plan

#### 1. Database Migration — Create `wallet_topup_requests` table
```sql
CREATE TABLE public.wallet_topup_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount numeric NOT NULL,
  payment_method text NOT NULL,        -- bkash, nagad, rocket, bank
  transaction_id text,
  account_number text,                 -- sender's number
  status text NOT NULL DEFAULT 'pending', -- pending, approved, rejected
  admin_note text,
  processed_by uuid,
  processed_at timestamptz,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.wallet_topup_requests ENABLE ROW LEVEL SECURITY;
-- Users manage own requests, admins manage all
CREATE POLICY "Users view own topup requests" ON public.wallet_topup_requests
  FOR SELECT TO authenticated USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Users insert own topup requests" ON public.wallet_topup_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins update topup requests" ON public.wallet_topup_requests
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin'));
```

#### 2. Fix Checkout Payment Method Display
- When no gateways are configured and "Manual Payment" shows, fetch payment instructions from `payment_gateways` table and display all active send-money numbers (bKash/Nagad/Rocket) with account details
- Ensure SSLCommerz gateway option appears when active
- Require Transaction ID for all manual/send-money methods before allowing "Place Order"
- Show clear step-by-step instructions: "1. Send ৳X to [number] via [method] 2. Enter Transaction ID below"

#### 3. Rebuild Student Wallet Page (`WalletPage.tsx`)
- Replace dummy "Add Funds" with a dialog containing:
  - Amount input
  - Payment method selector (bKash/Nagad/Rocket/Bank — fetched from active `payment_gateways` with send_money mode)
  - Show the admin's number/account details for selected method
  - Transaction ID input (required)
  - Submit button → inserts into `wallet_topup_requests`
  - Success notice: "Please wait 10-15 minutes. Your balance will be loaded after admin verification."
- Add "Request Withdrawal" button (similar to instructor wallet) with method, amount, account number fields
- Show pending top-up requests with status badges

#### 4. Update Instructor Wallet (`InstructorWallet.tsx`)
- Add same "Add Funds" flow as student wallet (top-up request with payment proof)

#### 5. Admin Wallet Management (`AdminWallets.tsx`)
- Add a "Top-Up Requests" tab showing all pending `wallet_topup_requests`
- Each request shows: user name, amount, payment method, transaction ID, date
- Admin can Approve (credits wallet via `credit_wallet` RPC + updates status) or Reject (with note)
- Also show withdrawal requests (existing `withdrawal_request` type in `wallet_transactions`)

### Files to Create/Modify

| Action | File | Purpose |
|--------|------|---------|
| Migration | SQL | Create `wallet_topup_requests` table with RLS |
| Edit | `src/pages/cart/Checkout.tsx` | Fix payment method display, show instructions for all methods |
| Edit | `src/pages/dashboard/WalletPage.tsx` | Add Funds dialog with payment proof, withdrawal request, pending requests |
| Edit | `src/pages/instructor/InstructorWallet.tsx` | Add same top-up request flow |
| Edit | `src/pages/admin/AdminWallets.tsx` | Add top-up request approval/rejection tab |

### Implementation Sequence
1. Database migration for `wallet_topup_requests`
2. Fix Checkout payment method display and instructions
3. Rebuild WalletPage with Add Funds + Withdrawal
4. Update InstructorWallet with Add Funds
5. Enhance AdminWallets with request management

