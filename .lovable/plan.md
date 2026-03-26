

## Problem

When a student has already purchased a course or eBook, the UI still shows pricing and "Add to Cart" buttons in multiple places:

1. **Course Detail page (mobile)**: The sticky purchase card with "Start Learning" renders below all tab content, so the user scrolls through overview, curriculum, instructor tabs before seeing the action button
2. **Course Catalog page**: Uses hardcoded MOCK_COURSES -- never shows real courses or enrollment status. Always shows prices and "Add" buttons even for purchased courses
3. **eBook Catalog page**: Always shows prices and cart buttons, never checks if the user already purchased
4. **eBook Detail page**: Already handles purchased state correctly but could be improved

## Plan

### 1. CourseDetail.tsx -- Add fixed bottom action bar for enrolled users on mobile

- When `isEnrolled` is true, render a **fixed bottom bar** (above BottomNav) with "Start/Continue Learning" button so the user doesn't need to scroll to the sidebar card
- On mobile, the sidebar enrolled card becomes redundant -- the fixed bar provides instant access
- Keep the sidebar card for desktop (lg+) as-is

### 2. CourseCatalog.tsx -- Replace MOCK_COURSES with real Supabase data + enrollment awareness

- Fetch courses from `courses` table instead of hardcoded mock data
- Fetch user's enrollments to identify purchased courses
- For enrolled courses: replace price/cart button with a green "Enrolled" badge and "Continue" button that navigates directly to the next uncompleted lesson
- For non-enrolled courses: keep current price + Add to Cart behavior

### 3. EbookCatalog.tsx -- Add purchase awareness to catalog cards

- Fetch user's purchased eBook IDs (via `order_items` with completed orders)
- For purchased eBooks: replace price/cart button with "Read Now" button that navigates to `/read/{id}`
- For non-purchased: keep current price + cart behavior

### 4. EbookDetail.tsx -- Add fixed bottom action bar for purchased state on mobile

- Similar to courses: when `isPurchased`, show a fixed bottom bar with "Read Now" button above BottomNav

### Files to modify

| File | Change |
|------|--------|
| `src/pages/courses/CourseDetail.tsx` | Add fixed mobile action bar for enrolled users |
| `src/pages/courses/CourseCatalog.tsx` | Replace mock data with Supabase query; add enrollment-aware card UI |
| `src/pages/ebooks/EbookCatalog.tsx` | Add purchase check; show "Read Now" for owned eBooks |
| `src/pages/ebooks/EbookDetail.tsx` | Add fixed mobile action bar for purchased state |

