

## Plan: Fix Certificate System — PDF Layout, Drag UX, Font Controls, Course Assignment

### Issues Identified

1. **PDF layout broken on download**: The canvas renders at display size (e.g. 600px wide) but `renderCertificateToCanvas` always uses 1122x793. The preview canvas is scaled down via `drawImage`, but the actual PDF generation uses the full 1122x793 — this is correct. However, the font sizes in `fields_config` are designed for the 1122x793 canvas but are raw pixel values. When the background image has different proportions or when CORS fails silently, the PDF breaks.

2. **Drag is not smooth**: The canvas redraws via `renderPreview` which is triggered by `useEffect` on `fields` change. But `renderPreview` loads the background image every frame — extremely slow. Drag updates `fields` state on every mouse move, causing async image loads per frame.

3. **Font style limited**: No italic option, no font family selection. Only normal/semibold/bold weights.

4. **No certificate assignment in Course Builder Settings tab**: The CourseBuilder Settings step (step 2) has a "Certificate" section but only shows a threshold percentage — no way to search/select/assign a certificate template.

5. **Builder UI needs polish**: No visual indicators on canvas showing which field is selected, no field labels on the canvas during editing.

### Fix Strategy

#### 1. Fix `certificateRenderer.ts` — Robust PDF Generation
- Cache the loaded background image so it's not re-fetched on every render
- Scale font sizes proportionally to the canvas dimensions (use base resolution 1122x793)
- Add italic support to `CertificateField` interface (`fontStyle: 'normal' | 'italic'`)
- Add `fontFamily` field support (Arial, Times New Roman, Georgia, Courier)
- Add `textAlign` support (left, center, right)
- Ensure CORS handling with fallback (draw white bg if image fails)
- For PDF: render at 2x resolution (2244x1586) for crisp output, then fit to A4 landscape

#### 2. Fix Drag — Smooth Canvas Interaction
- Pre-load and cache the background image once (store in a ref)
- On drag, render synchronously from the cached image — no async per frame
- Draw field labels/indicators on canvas during editing (dotted borders around selected field, small labels)
- Add visual cursor feedback (grab/grabbing)
- Debounce is unnecessary — just avoid async image loading in the drag loop

#### 3. Enhanced Font Controls in Builder
- Add `fontStyle` (normal/italic) toggle button per field
- Add `fontFamily` dropdown (Arial, Times New Roman, Georgia, Courier New)
- Add `textAlign` option (left/center/right)
- All persisted in `fields_config` JSONB

#### 4. Certificate Assignment in CourseBuilder Settings
- In CourseBuilder.tsx Settings step, replace the simple threshold input with a full certificate template selector:
  - Searchable dropdown showing all saved certificate templates
  - Each option shows template name, thumbnail preview, download rule badge
  - Selected template shown with preview card
  - Save updates `cert_template_id` on the course
- Also add this to CourseSettingsTab.tsx (admin) as an action in the dropdown

#### 5. Builder UI Improvements
- Show field position indicators on canvas (small colored dots with labels)
- Highlight selected field with a border/glow on the canvas
- Add "Add Custom Field" button to add extra text fields
- Show grid/guides toggle for alignment help
- Better preview section with "Download Sample PDF" button to test output

### Files to Modify

| File | Changes |
|------|---------|
| `src/lib/certificateRenderer.ts` | Image caching, 2x resolution PDF, italic/fontFamily/textAlign support, sync render method |
| `src/pages/admin/AdminCertificates.tsx` | Cached image ref, sync drag rendering, field indicators on canvas, italic/fontFamily/textAlign controls, add custom field button, sample PDF download |
| `src/pages/instructor/CourseBuilder.tsx` | Certificate template selector in Settings step with search |
| `src/pages/admin/course-management/CourseSettingsTab.tsx` | Certificate template assignment action in dropdown |
| `src/pages/dashboard/CertificatesPage.tsx` | Minor: pass fontFamily/fontStyle to renderer |

### Technical Details

**Image caching approach**:
```text
useRef<HTMLImageElement | null> for cached background
Load once on backgroundUrl change
Sync render function: draw cached image + overlay fields
No await in drag loop
```

**CertificateField interface additions**:
```text
fontStyle: 'normal' | 'italic'
fontFamily: 'Arial' | 'Times New Roman' | 'Georgia' | 'Courier New'
textAlign: 'left' | 'center' | 'right'
```

**PDF quality fix**:
```text
Render canvas at 2244x1586 (2x A4 landscape)
Export as JPEG quality 0.95
jsPDF format matches canvas dimensions
Result: crisp text, properly positioned elements
```

**Course Builder certificate selector**:
```text
Fetch certificate_templates via useQuery
Searchable select with template name + rule badge
On select: update form.cert_template_id
On save: persist to courses table
```

### Implementation Sequence
1. Update `CertificateField` interface and renderer with caching, 2x quality, new font props
2. Rewrite AdminCertificates builder with cached sync rendering, smooth drag, enhanced controls
3. Add certificate template selector to CourseBuilder Settings
4. Add certificate assignment to admin CourseSettingsTab
5. Update student CertificatesPage to pass new font properties

