

# Implementation Plan

This plan covers 4 remaining items (super_admin was already assigned in a previous message).

---

## 1. Fix Cart Page Design Mismatch

**Problem**: From the screenshot, the course catalog cards on mobile show emoji placeholders (🧵) instead of real thumbnails, and the card styling in dark mode has low contrast. The cart page items also use emoji placeholders and lack thumbnail images.

**Changes**:
- **CartPage.tsx**: Display `thumbnail_url` from the cart item instead of emoji placeholders. Add proper image fallback. Fix mobile padding so items don't collide with the bottom nav.
- **CartStore**: The `CartItem` interface already has `thumbnail_url` — ensure `CourseCatalog` passes it when adding to cart.
- **CourseCatalog.tsx**: Use actual `thumbnail_url` from course data instead of the 🧵 emoji gradient. Improve dark mode card contrast with proper `bg-card` and border colors.

---

## 2. Integrated Wallet System (All Roles)

**Current state**: `wallets` and `wallet_transactions` tables exist. `WalletPage.tsx` exists for students. But wallets can't be inserted (no INSERT RLS), and there's no admin wallet management or instructor earnings integration.

**Changes**:

### Database (migrations)
- Add INSERT policy on `wallets` so the system can create wallets for users (via admin or on signup trigger)
- Create a DB function `ensure_wallet(user_id)` that creates a wallet if one doesn't exist and returns it
- Create a DB function `credit_wallet(user_id, amount, description, reference_id)` and `debit_wallet(...)` that atomically update balance and insert a transaction
- Add admin RLS on `wallets` and `wallet_transactions` for full read access

### Admin Panel
- **AdminWallets.tsx**: New page showing all user wallets with balances, search by user, and ability to manually credit/debit a user's wallet (e.g., refunds, bonuses)
- Add "Wallets" nav item to `AdminSidebar.tsx`
- Add route in `App.tsx` under `/admin/wallets`

### Student Dashboard  
- **WalletPage.tsx**: Add "Pay with Wallet" option awareness, show pending credits from referrals
- Auto-create wallet on first visit using `ensure_wallet`

### Instructor Portal
- **InstructorWallet.tsx**: New page showing instructor earnings wallet, revenue share credits, and withdrawal requests
- Add "Wallet" nav item to `InstructorSidebar.tsx`

### Checkout Integration
- **Checkout.tsx**: Add wallet payment option — if balance >= total, allow full wallet payment; otherwise show partial wallet + bKash/Nagad option

---

## 3. Advanced Customization System (WordPress-like)

**Current state**: `site_settings` table exists with basic key-value pairs. `AdminSettings.tsx` has 7 hardcoded fields.

**Changes**:

### Database (migrations)
- Create `pages` table: `id, title, slug, content (jsonb), status (draft/published), template, meta_title, meta_description, author_id, created_at, updated_at, sort_order`
- Create `menus` table: `id, name, location (header/footer/sidebar), items (jsonb array of {label, url, icon, children}), created_at`
- Create `media_library` table: `id, file_url, file_name, file_type, file_size, alt_text, uploaded_by, created_at`
- Expand `site_settings` with keys for: `logo_url`, `favicon_url`, `primary_color`, `accent_color`, `footer_text`, `custom_css`, `custom_header_scripts`, `google_analytics_id`, `header_announcement`

### Admin Pages
- **AdminAppearance.tsx**: Theme customizer with live preview — colors (primary, accent, background), logo upload, favicon, custom CSS editor
- **AdminMenus.tsx**: Drag-and-drop menu builder for header and footer navigation — add/remove/reorder links with nested children support
- **AdminMedia.tsx**: Media library with image upload to Supabase Storage, grid/list view, search, copy URL, delete
- Expand **AdminSettings.tsx**: Add sections for SEO defaults, analytics, scripts, announcements, social links

### Frontend Integration
- Create `useSettings()` hook that fetches all `site_settings` and caches them
- Apply dynamic logo, colors, and announcement bar from settings
- Render menus from the `menus` table in Header and Footer

---

## 4. Content Management System (WordPress-like)

**Changes**:

### Page Builder
- **AdminPages.tsx**: List all pages with status, create/edit/delete. Each page has a block-based content editor.
- **PageEditor.tsx**: Block-based editor supporting:
  - **Text blocks**: Rich text with headings, bold, lists (using a simple markdown or contenteditable approach)
  - **Image blocks**: Upload or select from media library
  - **Video blocks**: Embed YouTube/Vimeo
  - **Button blocks**: CTA with customizable text, link, and style
  - **Columns blocks**: 2 or 3 column layouts
  - **Spacer blocks**: Adjustable spacing
  - **HTML blocks**: Raw HTML for advanced users
- Drag-and-drop block reordering
- Live preview panel
- SEO fields (meta title, description, OG image) per page

### Blog/Posts System
- Create `posts` table: `id, title, slug, content (jsonb), excerpt, featured_image_url, category, tags (text[]), status, author_id, published_at, created_at`
- **AdminPosts.tsx**: CRUD for blog posts with the same block editor
- **BlogList.tsx** + **BlogPost.tsx**: Public pages for viewing posts

### Dynamic Page Rendering
- **DynamicPage.tsx**: Renders any page from the `pages` table by slug
- **BlockRenderer.tsx**: Component that takes JSON blocks and renders them as React components
- Add catch-all route `/:slug` before the 404 route that tries to load a dynamic page

### Routes & Navigation
- Add admin routes: `/admin/pages`, `/admin/pages/new`, `/admin/pages/:id`, `/admin/posts`, `/admin/media`, `/admin/menus`, `/admin/appearance`
- Add sidebar items to `AdminSidebar.tsx`: Pages, Posts, Media, Menus, Appearance
- Add public routes: `/blog`, `/blog/:slug`, `/:slug` (dynamic pages)

---

## Technical Details

### File Changes Summary
| Area | Files |
|------|-------|
| Cart fix | `CartPage.tsx`, `CourseCatalog.tsx`, `cartStore.ts` |
| Wallet | New migration, `AdminWallets.tsx`, `InstructorWallet.tsx`, update `WalletPage.tsx`, `Checkout.tsx`, `AdminSidebar.tsx`, `InstructorSidebar.tsx`, `App.tsx` |
| Customization | New migration (menus, media_library), `AdminAppearance.tsx`, `AdminMenus.tsx`, `AdminMedia.tsx`, update `AdminSettings.tsx`, `AdminSidebar.tsx`, `Header.tsx`, `Footer.tsx`, `useSettings.ts` hook |
| CMS | New migration (pages, posts), `AdminPages.tsx`, `PageEditor.tsx`, `BlockRenderer.tsx`, `DynamicPage.tsx`, `AdminPosts.tsx`, `BlogList.tsx`, `BlogPost.tsx`, `App.tsx`, `AdminSidebar.tsx` |

### Implementation Order
1. Cart design fix (quick win)
2. Wallet system (database + admin + student + instructor)
3. Media library + Settings expansion (foundation for CMS)
4. Menu builder + Appearance customizer
5. Page builder with block editor
6. Blog/Posts system

This is a large scope. I recommend implementing in phases — starting with items 1-2 in this session, then 3-5 in follow-up sessions.

