

# Online Textile School — Full LMS Platform Build Plan

This is a massive platform with 6 phases spanning 16+ weeks of work. Following the PRD's phasing strategy, I will implement **Phase 1 (Foundation)** first, then iterate through subsequent phases. Each phase will be a separate implementation cycle.

---

## Phase 1 — Foundation (Current Scope)

### 1. Design System Setup
- Update `index.css` with the PRD color tokens: Dark Teal primary (`#084C61`), Soft Slate secondary (`#E9ECEF`), Terracotta accent (`#DB504A`), text colors, status colors, dark mode palette
- Add Google Fonts: **Sora** (headings), **DM Sans** (body), **JetBrains Mono** (code)
- Update `tailwind.config.ts` with custom colors, breakpoints (xs: 375px), and typography
- Copy the uploaded OTS logo to `src/assets/OTS_LOGO.png`

### 2. Database Schema (Supabase Migration)
Create core tables needed for Phase 1:
- `user_profiles` — extended user data (name, roll_id, phone, avatar, blood_group, DOB, university, district, etc.)
- `roles` — role definitions (super_admin, admin, instructor, student, etc.)
- `user_roles` — user-role mapping with `has_role()` security definer function
- `categories` — course/eBook categories (Spinning, Weaving, Dyeing, Knitting, etc.)
- `courses` — full course table with all fields from PRD
- `course_sections` and `lessons` — curriculum structure
- `hero_slides` — admin-configurable hero slider
- `site_settings` — key-value site configuration
- Enable RLS on all tables with appropriate policies

### 3. Authentication System
- Registration page (`/auth/register`) with fields: Full Name, Email, Phone, Password, Confirm Password, Referral Code, Blood Group, University, District
- Login page (`/auth/login`) with Email/Password + Google OAuth + Remember Me + Forgot Password
- Password reset flow
- Edge Function `on-new-user`: auto-create `user_profiles` entry, assign `student` role, create wallet, generate Roll ID
- Role-based redirect after login (admin → `/admin/dashboard`, instructor → `/instructor/dashboard`, student → `/profile`)

### 4. Layout Components
- **Top Utility Bar**: Phone, email, announcement ticker, social icons (hidden on mobile)
- **Main Header/Navbar**: Sticky with logo, primary nav (Home, Courses, eBooks, Live Classes, Community, Blog, About), search bar, cart icon with badge, auth controls
- **Mobile Navigation**: Sticky top header + fixed bottom nav bar (Home, Courses, Cart, Notifications, Profile)
- **Courses Mega-Dropdown**: Categories grid (Spinning, Weaving, Dyeing, etc.)
- **Footer**: 4-column layout with logo, course categories, quick links, contact info, newsletter input, copyright bar

### 5. Homepage Sections
- **Hero Section**: Full-width auto-playing slider (3-5 slides from `hero_slides` table), gradient overlay, H1/subheading, CTA buttons, countdown timer
- **Live Platform Statistics**: 4-column stat grid with count-up animation on scroll
- **Featured Courses**: Category filter tabs + course card grid (thumbnail, badge, title, rating, price, instructor, Add to Cart)
- **eBook Showcase**: Horizontal scroll carousel with cover, title, author, rating, price
- **Instructor Spotlight**: Instructor cards with avatar, name, specialization, stats
- **Testimonials & Student Map**: Carousel + Leaflet.js map placeholder
- **Free Demo Class CTA**: Split layout with video embed + email capture form

### 6. Course Catalog & Detail Pages
- **Course Catalog** (`/courses`): Left sidebar filters (category, price, difficulty, duration, rating) + course card grid with sort dropdown + search
- **Course Detail** (`/courses/[slug]`): Breadcrumb, title, description, rating, instructor, intro video embed, tabs (Overview, Curriculum accordion, Instructor, Reviews, Q&A), sticky purchase card with price/CTA

### 7. Guest Cart & Checkout
- **Cart Page** (`/cart`): Item list with thumbnail/title/price/remove, order summary with coupon input, localStorage persistence for guests
- **Checkout Page** (`/checkout`): Full Name, Email, Phone, District, order summary, guest redirect to login with return URL

### 8. Routing Setup
All routes configured in `App.tsx`:
- `/` — Homepage
- `/courses` — Course catalog
- `/courses/:slug` — Course detail
- `/ebooks` — eBook catalog
- `/cart` — Cart
- `/checkout` — Checkout
- `/auth/login`, `/auth/register`, `/auth/forgot-password` — Auth pages
- `/profile` — Student dashboard (protected)
- `/admin/dashboard` — Admin panel (protected)
- `/instructor/dashboard` — Instructor portal (protected)

---

## Technical Details

**Project Structure** (following PRD recommendations):
```text
src/
  components/
    layout/         Header, Footer, Sidebar, BottomNav, UtilityBar
    features/
      auth/         LoginForm, RegisterForm, ForgotPassword
      courses/      CourseCard, CourseCatalog, CourseDetail
      cart/         CartPage, CheckoutForm
      home/         HeroSlider, StatsSection, FeaturedCourses...
  pages/            All route pages
  hooks/            useAuth, useCart, useRealtime
  lib/              utils, constants, analytics
  stores/           cartStore (Zustand or context)
  types/            shared TypeScript types
```

**Key Libraries to Add**: `zustand` (state for cart), `lucide-react` (icons), `embla-carousel-react` (carousels), `react-intersection-observer` (scroll animations), `zod` (form validation), `react-hook-form` (forms)

**Database Migration**: ~15 tables created via Supabase migration tool with RLS policies and the `has_role()` security definer function

**Edge Function**: `on-new-user` deployed for post-registration automation

---

## Future Phases (Not Built Now)
- **Phase 2**: Payments (bKash/Nagad/Stripe/PayPal), Student Dashboard, Lesson Player, eBook Reader
- **Phase 3**: Progress tracking, Quizzes, Assignments, Certificates, Wallet, Referrals
- **Phase 4**: Instructor Portal, Course Builder, Admin Panel
- **Phase 5**: Google integrations, Community, Messaging, Live Classes
- **Phase 6**: Dark mode, Accessibility, SEO, Performance, PWA

