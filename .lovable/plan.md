

## Plan: Advanced Certificate Management System

### Overview
Rebuild the certificate system from a static template picker into a full-featured certificate builder with background image upload, draggable field positioning, download condition rules, course assignment, PDF generation, download tracking, and live preview.

### Database Changes

**New table: `certificate_templates`**
- `id`, `name`, `background_url` (uploaded PNG/JPG), `fields_config` (JSONB — positions/visibility of each dynamic field), `download_rule` (enum: `gradebook_pass`, `course_complete`, `anytime`), `min_score_pct` (integer, used when rule = `gradebook_pass`), `custom_texts` (JSONB — extra text lines), `created_by`, `created_at`, `updated_at`

**Alter `courses` table** — the existing `certificate_template_id` column (integer) needs to reference templates. We'll add a new UUID column `cert_template_id` referencing `certificate_templates`.

**Alter `certificates` table** — add:
- `download_count` (integer, default 0)
- `template_snapshot` (JSONB — frozen copy of template at issue time for consistency)
- `downloaded_at` (timestamptz, last download time)

RLS: admins/instructors manage templates; students read their own certificates.

### Admin Certificate Builder (Rewrite `AdminCertificates.tsx`)

**Three-tab layout:**

1. **Templates Tab** — list all saved templates with thumbnail preview, course assignment count, total downloads. Create/Edit/Delete actions.

2. **Builder Tab** (the core feature):
   - **Left panel — Settings:**
     - Template name input
     - Background image uploader (PNG/JPG/JPEG) via Cloudinary
     - Download rule selector: "Based on Gradebook Score" / "Course Completion Only" / "Always Available"
     - If gradebook-based: minimum score percentage slider (connected to gradebook weighted scoring logic)
     - Course assignment multi-select (which courses use this template)
   - **Right panel — Visual Editor:**
     - Shows uploaded background image as canvas (landscape A4 aspect ratio)
     - Overlay draggable/repositionable field blocks: Student Name, Certificate Number, Course Title, Completion Date, Instructor Signature, Custom Text fields
     - Each field has: position (x%, y%), font size, font color, font weight controls
     - Live preview updates as fields are moved/configured
   - **Preview button** — renders the certificate as it would appear in PDF with sample data

3. **Issued Certificates Tab** — table of all issued certificates across all courses with: student name, course, template used, score, issued date, download count. Filterable by course.

### PDF Download System

- Use `html-to-canvas` + `jsPDF` (or pure canvas approach) to render the certificate client-side:
  - Load background image onto canvas
  - Overlay text fields at stored x/y positions with configured fonts
  - Export as PDF (A4 landscape)
- Download button on student `CertificatesPage.tsx`:
  - Check download eligibility based on template's `download_rule`:
    - `gradebook_pass`: fetch student's gradebook final score, compare to `min_score_pct`
    - `course_complete`: check `enrollments.completed_at` is not null
    - `anytime`: always allowed
  - Profile completeness check remains (100% required)
  - Increment `download_count` on successful download
- Preview mode in admin builder uses same rendering pipeline with sample data

### Instructor Certificates Page Update

- Show templates assigned to their courses
- View issued certificates for their courses with download stats
- Can preview how the certificate looks for their course

### Student Certificates Page Update

- Show eligibility status per certificate (why locked: profile incomplete, score too low, course not finished)
- Download as PDF button (generates on-the-fly using template config)
- Show download count per certificate

### Files

| Action | File | Purpose |
|--------|------|---------|
| Migration | SQL | Create `certificate_templates`, alter `certificates` + `courses` |
| Rewrite | `src/pages/admin/AdminCertificates.tsx` | Full 3-tab certificate management with visual builder |
| Create | `src/lib/certificateRenderer.ts` | Canvas-based PDF generation utility |
| Edit | `src/pages/dashboard/CertificatesPage.tsx` | Add eligibility logic + PDF download |
| Edit | `src/pages/instructor/InstructorCertificates.tsx` | Add template preview + download stats |

### Implementation Sequence
1. Database migration (new table + alter existing)
2. Create `certificateRenderer.ts` (canvas + jsPDF PDF generation)
3. Rewrite `AdminCertificates.tsx` with 3-tab layout and visual builder
4. Update student `CertificatesPage.tsx` with eligibility + PDF download
5. Update instructor certificates with stats

