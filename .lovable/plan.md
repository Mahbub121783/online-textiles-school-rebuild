

## Plan: Fix 404 on Page Refresh (SPA Routing Fallback)

### Problem
When refreshing any page on the published site (e.g., `/courses`, `/dashboard`, `/admin`), the hosting server returns a raw **404: NOT_FOUND** error instead of serving the app. This is because the site is a Single Page Application (SPA) — all routing is handled client-side by React Router, but the server doesn't know to serve `index.html` for non-root paths.

### Root Cause
The `public/` folder is missing a `_redirects` file that tells the hosting platform to serve `index.html` for all routes, letting React Router handle navigation.

### Solution
Create a single file:

| Action | File | Purpose |
|--------|------|---------|
| Create | `public/_redirects` | SPA fallback rule: serve `index.html` for all routes |

**File content:**
```
/*    /index.html   200
```

This single line tells the hosting server: "For any URL path, serve `index.html` with a 200 status code." React Router then takes over and renders the correct page.

### What This Fixes
- Refreshing any page on mobile or desktop
- Directly visiting deep links (e.g., `/courses/some-course`, `/dashboard/settings`)
- Sharing URLs that link to specific pages
- All routes: auth, dashboard, instructor, admin, ebooks, blog, CMS pages

No other code changes are needed.

