

## Plan: Add "Setup" and "Payment" Admin Menus

### Overview
Two new collapsible sidebar menus in the admin panel:
1. **Setup** -- SMTP configuration + Email Templates editor
2. **Payment** -- Payment gateway settings + Payment dashboard with revenue analytics, refund system, and user/instructor financial views

### Architecture
Same URL-param routing pattern as CMS and Instructor Management:
- `/admin/setup` (default: smtp), `/admin/setup/:tab`
- `/admin/payment` (default: dashboard), `/admin/payment/:tab`

```text
Admin Sidebar
├── Dashboard
├── Users
├── Instructor Mgmt (collapsible)
├── CMS (collapsible)
├── Setup (collapsible) ← NEW
│   ├── SMTP
│   └── Email Templates
├── Payment (collapsible) ← NEW
│   ├── Dashboard
│   ├── Settings
│   └── Refunds
├── Coupons
├── Pages
├── ...
```

### Database Changes

**New table: `payment_gateways`** -- stores gateway credentials
- `id uuid PK`, `gateway_name text` (bkash/nagad/rocket/bank/uddoktapay/sslcommerz), `display_name text`, `credentials jsonb`, `is_active boolean default false`, `created_at`, `updated_at`
- RLS: admin/super_admin only for all operations

**New table: `refund_requests`** -- tracks refund processing
- `id uuid PK`, `order_id uuid`, `user_id uuid`, `amount numeric`, `refund_method text` (direct/wallet), `transaction_reference text`, `reason text`, `status text default 'pending'`, `processed_by uuid`, `processed_at timestamptz`, `created_at`
- RLS: admin can manage, users can view own

### Files to Create

**1. `src/pages/admin/AdminSetup.tsx`** -- Shell component
- Maps tab param to SMTP and EmailTemplates components

**2. `src/pages/admin/setup/SmtpSettingsTab.tsx`**
- Form to configure SMTP: Host, Port, Username, Password, Encryption (TLS/SSL/None), From Email, From Name
- Stores in `site_settings` with keys like `smtp_host`, `smtp_port`, `smtp_user`, `smtp_pass`, etc.
- "Test Connection" button that shows a toast
- "Save SMTP Settings" button

**3. `src/pages/admin/setup/EmailTemplatesTab.tsx`**
- List of template types: Order Confirmation, Order Cancellation, Instructor Approved, Instructor Rejected, Student Account Approved, Student Account Rejected, Password Reset, Welcome Email, Enrollment Confirmation, Certificate Issued
- Each template: editable Subject + Rich text body with placeholder variables (e.g., `{{user_name}}`, `{{order_id}}`)
- Stores in `site_settings` as JSON (key: `email_template_<type>`, value: JSON with subject + body)
- Preview button to see rendered template

**4. `src/pages/admin/AdminPayment.tsx`** -- Shell component
- Maps tab param to Dashboard, Settings, Refunds

**5. `src/pages/admin/payment/PaymentDashboardTab.tsx`**
- Top metric cards: Total Revenue, Total Refunds, Net Revenue, Pending Orders
- Chart: Revenue by payment platform (bKash/Nagad/Rocket/Bank/UddoktaPay)
- Account-wise payment breakdown table from `orders` + `invoices`
- User/Instructor financial selector: dropdown to pick any user/instructor and see their payment history, wallet balance, and revenue split

**6. `src/pages/admin/payment/PaymentSettingsTab.tsx`**
- Gateway configuration cards for each provider:
  - **bKash**: Merchant Number, API Key, API Secret, Sandbox toggle
  - **Nagad**: Merchant ID, Public Key, Private Key, Sandbox toggle
  - **Rocket**: Merchant Number, API credentials
  - **Bank Transfer**: Bank Name, Account Name, Account Number, Branch, Routing Number
  - **UddoktaPay**: API Key, Webhook Secret (pre-filled from existing setup)
  - **SSLCommerz**: Store ID, Store Password, Sandbox toggle
- Each gateway has an Enable/Disable toggle and a Save button
- Reads/writes `payment_gateways` table

**7. `src/pages/admin/payment/RefundsTab.tsx`**
- Refund initiation: search by Order ID or Transaction Reference
- Shows order details, items, payment method, user info
- Two refund options: "Direct Refund" (marks as refunded via original payment method) or "Wallet Credit" (calls `credit_wallet` RPC)
- Refund queue table: all refund requests with status (Pending/Processed/Rejected)
- Connects to instructor revenue: if a course refund, deducts from instructor's revenue share

### Files to Modify

**8. `src/components/layout/AdminSidebar.tsx`**
- Add "Setup" collapsible menu with Wrench icon between CMS and bottomItems
- Add "Payment" collapsible menu with CreditCard icon after Setup
- Remove standalone "Wallets" from bottomItems (absorbed into Payment)

**9. `src/App.tsx`**
- Add lazy imports for AdminSetup, AdminPayment
- Add routes: `setup`, `setup/:tab`, `payment`, `payment/:tab`

### Technical Details
- All settings stored in `site_settings` table (SMTP) or new `payment_gateways` table (gateway creds)
- Payment dashboard queries `orders`, `invoices`, `wallet_transactions`, `wallets`, `user_profiles`, `user_roles` for comprehensive financial view
- Refund system uses existing `credit_wallet` RPC for wallet refunds and logs to `refund_requests`
- SMTP credentials stored encrypted-at-rest in Supabase (via site_settings) -- actual sending uses Edge Functions
- Email templates stored as JSON in `site_settings`, rendered server-side by Edge Functions when sending

