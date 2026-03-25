
-- Seed Courses (8 courses across categories)
INSERT INTO courses (id, title, slug, category_id, price, discount_price, description, short_description, difficulty_level, is_published, total_lessons, total_duration_minutes, enrollment_count, avg_rating, language, thumbnail_url, review_status) VALUES
('a1000001-0000-0000-0000-000000000001', 'Complete Spinning Technology', 'complete-spinning-technology', 1, 2500, 1800, 'Master the fundamentals and advanced concepts of spinning technology. This comprehensive course covers ring spinning, rotor spinning, air-jet spinning, and modern developments in yarn manufacturing. Ideal for textile engineering students and professionals looking to deepen their understanding of fiber-to-yarn conversion processes.', 'Master spinning from fiber to yarn with hands-on industry examples.', 'Beginner', true, 24, 720, 342, 4.7, 'en', 'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=600', 'approved'),
('a1000001-0000-0000-0000-000000000002', 'Advanced Weaving Techniques', 'advanced-weaving-techniques', 2, 3000, 2200, 'Explore weaving from basic plain weave to complex jacquard patterns. Learn loom mechanics, fabric design, warp preparation, and production planning. Includes case studies from leading Bangladeshi weaving mills.', 'From plain weave to jacquard — become a weaving expert.', 'Intermediate', true, 18, 540, 215, 4.5, 'en', 'https://images.unsplash.com/photo-1596367407372-96cb88503db6?w=600', 'approved'),
('a1000001-0000-0000-0000-000000000003', 'Dyeing & Finishing Masterclass', 'dyeing-finishing-masterclass', 3, 2800, NULL, 'A complete guide to textile dyeing and finishing processes. Covers pre-treatment, dyeing chemistry, color matching, printing techniques, and finishing treatments for various fiber types. Includes lab demonstrations and industry best practices.', 'Learn every step of dyeing and finishing with lab demos.', 'Intermediate', true, 30, 900, 478, 4.8, 'en', 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=600', 'approved'),
('a1000001-0000-0000-0000-000000000004', 'Knitting Technology Fundamentals', 'knitting-technology-fundamentals', 4, 2000, 1500, 'Understand weft knitting, warp knitting, and modern knitting machinery. Learn about stitch formation, fabric structures, and quality parameters for knitted textiles.', 'Weft & warp knitting essentials for modern textile professionals.', 'Beginner', true, 16, 480, 189, 4.3, 'en', 'https://images.unsplash.com/photo-1558171813-4c088753af8f?w=600', 'approved'),
('a1000001-0000-0000-0000-000000000005', 'Garments Manufacturing A to Z', 'garments-manufacturing-a-to-z', 5, 3500, 2500, 'End-to-end garments manufacturing: pattern making, cutting, sewing, quality control, and production management. Real factory floor case studies from Bangladesh RMG industry.', 'Complete garments production knowledge with real factory insights.', 'Beginner', true, 28, 840, 612, 4.9, 'en', 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=600', 'approved'),
('a1000001-0000-0000-0000-000000000006', 'Textile Quality Control & Testing', 'textile-quality-control-testing', 6, 2200, NULL, 'Learn ISO and ASTM testing standards for textile products. Covers tensile strength, color fastness, shrinkage, pilling, and fabric defect analysis with practical testing procedures.', 'ISO & ASTM testing standards with practical lab procedures.', 'Advanced', true, 20, 600, 156, 4.6, 'en', 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=600', 'approved'),
('a1000001-0000-0000-0000-000000000007', 'Textile Merchandising & Costing', 'textile-merchandising-costing', 9, 2800, 1999, 'Master merchandising skills: costing, negotiation, order management, and supply chain coordination. Covers T&A planning, LC documentation, and buyer communication.', 'Learn costing, negotiation, and order management for textile trade.', 'Intermediate', true, 22, 660, 287, 4.4, 'en', 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600', 'approved'),
('a1000001-0000-0000-0000-000000000008', 'Yarn Technology & Testing', 'yarn-technology-testing', 8, 1800, NULL, 'Deep dive into yarn properties, classification, numbering systems, and testing methods. Understand count, twist, strength, evenness, and hairiness testing for quality yarns.', 'Understand yarn properties, numbering, and quality testing.', 'Beginner', true, 14, 420, 198, 4.2, 'en', 'https://images.unsplash.com/photo-1597873618537-64a04cc09999?w=600', 'approved');

-- Seed Course Sections
INSERT INTO course_sections (id, course_id, title, sort_order) VALUES
-- Spinning course sections
('b1000001-0000-0000-0000-000000000001', 'a1000001-0000-0000-0000-000000000001', 'Introduction to Spinning', 1),
('b1000001-0000-0000-0000-000000000002', 'a1000001-0000-0000-0000-000000000001', 'Ring Spinning Technology', 2),
('b1000001-0000-0000-0000-000000000003', 'a1000001-0000-0000-0000-000000000001', 'Modern Spinning Systems', 3),
-- Weaving course sections
('b1000001-0000-0000-0000-000000000004', 'a1000001-0000-0000-0000-000000000002', 'Weaving Fundamentals', 1),
('b1000001-0000-0000-0000-000000000005', 'a1000001-0000-0000-0000-000000000002', 'Loom Mechanisms', 2),
-- Dyeing course sections
('b1000001-0000-0000-0000-000000000006', 'a1000001-0000-0000-0000-000000000003', 'Pre-treatment Processes', 1),
('b1000001-0000-0000-0000-000000000007', 'a1000001-0000-0000-0000-000000000003', 'Dyeing Chemistry', 2),
('b1000001-0000-0000-0000-000000000008', 'a1000001-0000-0000-0000-000000000003', 'Finishing Techniques', 3),
-- Garments course sections
('b1000001-0000-0000-0000-000000000009', 'a1000001-0000-0000-0000-000000000005', 'Pattern Making & Cutting', 1),
('b1000001-0000-0000-0000-000000000010', 'a1000001-0000-0000-0000-000000000005', 'Sewing & Assembly', 2),
('b1000001-0000-0000-0000-000000000011', 'a1000001-0000-0000-0000-000000000005', 'Quality & Production Management', 3);

-- Seed Lessons
INSERT INTO lessons (id, section_id, title, duration_minutes, sort_order, is_preview, lesson_type, video_url, description) VALUES
-- Spinning lessons
('c1000001-0000-0000-0000-000000000001', 'b1000001-0000-0000-0000-000000000001', 'What is Spinning? — Overview', 25, 1, true, 'video', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Introduction to the spinning process and its importance in textile manufacturing.'),
('c1000001-0000-0000-0000-000000000002', 'b1000001-0000-0000-0000-000000000001', 'Fiber Properties & Selection', 30, 2, false, 'video', NULL, 'Understanding fiber properties that affect yarn quality.'),
('c1000001-0000-0000-0000-000000000003', 'b1000001-0000-0000-0000-000000000001', 'Blow Room Operations', 35, 3, false, 'video', NULL, 'Complete blow room process: opening, cleaning, and mixing.'),
('c1000001-0000-0000-0000-000000000004', 'b1000001-0000-0000-0000-000000000002', 'Ring Frame Mechanism', 40, 1, false, 'video', NULL, 'Detailed study of ring frame drafting, twisting, and winding.'),
('c1000001-0000-0000-0000-000000000005', 'b1000001-0000-0000-0000-000000000002', 'Yarn Twist & Count Calculation', 30, 2, false, 'video', NULL, 'Learn to calculate yarn count and twist per inch.'),
('c1000001-0000-0000-0000-000000000006', 'b1000001-0000-0000-0000-000000000003', 'Rotor Spinning (Open-End)', 35, 1, true, 'video', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Principles and advantages of open-end rotor spinning.'),
('c1000001-0000-0000-0000-000000000007', 'b1000001-0000-0000-0000-000000000003', 'Air-Jet Spinning Technology', 30, 2, false, 'video', NULL, 'Modern air-jet spinning: Murata Vortex and beyond.'),
-- Weaving lessons
('c1000001-0000-0000-0000-000000000008', 'b1000001-0000-0000-0000-000000000004', 'Basic Weave Structures', 30, 1, true, 'video', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Plain, twill, and satin weave structures explained.'),
('c1000001-0000-0000-0000-000000000009', 'b1000001-0000-0000-0000-000000000004', 'Warp & Weft Preparation', 35, 2, false, 'video', NULL, 'Warping, sizing, and weft preparation processes.'),
('c1000001-0000-0000-0000-000000000010', 'b1000001-0000-0000-0000-000000000005', 'Shedding, Picking & Beating', 40, 1, false, 'video', NULL, 'Primary loom motions in detail.'),
-- Dyeing lessons
('c1000001-0000-0000-0000-000000000011', 'b1000001-0000-0000-0000-000000000006', 'Scouring & Bleaching', 30, 1, true, 'video', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Chemical processes for fabric preparation.'),
('c1000001-0000-0000-0000-000000000012', 'b1000001-0000-0000-0000-000000000007', 'Reactive Dyeing of Cotton', 35, 1, false, 'video', NULL, 'Step-by-step reactive dyeing process.'),
('c1000001-0000-0000-0000-000000000013', 'b1000001-0000-0000-0000-000000000007', 'Color Matching & Recipe', 30, 2, false, 'video', NULL, 'Computer color matching and dye recipe formulation.'),
('c1000001-0000-0000-0000-000000000014', 'b1000001-0000-0000-0000-000000000008', 'Mechanical Finishing', 25, 1, false, 'video', NULL, 'Calendering, sanforizing, and raising.'),
-- Garments lessons
('c1000001-0000-0000-0000-000000000015', 'b1000001-0000-0000-0000-000000000009', 'Pattern Grading Basics', 35, 1, true, 'video', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'How to grade patterns across sizes.'),
('c1000001-0000-0000-0000-000000000016', 'b1000001-0000-0000-0000-000000000009', 'Marker Making & Cutting', 30, 2, false, 'video', NULL, 'Efficient marker planning and cutting techniques.'),
('c1000001-0000-0000-0000-000000000017', 'b1000001-0000-0000-0000-000000000010', 'Sewing Machine Types & Operations', 40, 1, false, 'video', NULL, 'Overview of industrial sewing machines.'),
('c1000001-0000-0000-0000-000000000018', 'b1000001-0000-0000-0000-000000000011', 'AQL Inspection Standards', 30, 1, false, 'video', NULL, 'Understanding AQL sampling and defect classification.');

-- Seed Ebooks (6 ebooks)
INSERT INTO ebooks (id, title, slug, category_id, price, discount_price, description, author, page_count, is_published, cover_url) VALUES
('d1000001-0000-0000-0000-000000000001', 'Textile Fiber Science Handbook', 'textile-fiber-science-handbook', 1, 500, 350, 'A comprehensive reference guide covering natural and synthetic fibers, their properties, identification methods, and applications in modern textile manufacturing.', 'Dr. Md. Rahman', 280, true, 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400'),
('d1000001-0000-0000-0000-000000000002', 'Weaving Calculations & Formulas', 'weaving-calculations-formulas', 2, 400, NULL, 'Essential calculations for weavers: reed count, EPI, PPI, crimp%, production calculations, and cost analysis with worked examples.', 'Engr. Kamal Hossain', 180, true, 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=400'),
('d1000001-0000-0000-0000-000000000003', 'Dyeing Recipe Book — 500+ Formulas', 'dyeing-recipe-book-500-formulas', 3, 800, 599, 'The ultimate dyeing recipe collection: reactive, disperse, vat, and acid dyes. Includes shade percentages, auxiliaries, and process parameters.', 'Prof. Anisur Rahman', 420, true, 'https://images.unsplash.com/photo-1589998059171-988d887df646?w=400'),
('d1000001-0000-0000-0000-000000000004', 'RMG Industry Guide Bangladesh', 'rmg-industry-guide-bangladesh', 5, 600, NULL, 'Complete guide to Bangladesh''s Ready-Made Garments industry: compliance, buyer requirements, production planning, and export documentation.', 'Textile Research Team', 320, true, 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400'),
('d1000001-0000-0000-0000-000000000005', 'Quality Control Manual for Textiles', 'quality-control-manual-textiles', 6, 450, 299, 'Standard operating procedures for textile testing labs. Covers ASTM, ISO, AATCC test methods with step-by-step instructions.', 'QC Expert Panel', 240, true, 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=400'),
('d1000001-0000-0000-0000-000000000006', 'Textile Merchandising Pocket Guide', 'textile-merchandising-pocket-guide', 9, 350, NULL, 'Quick reference for merchandisers: costing formulas, LC terms, incoterms, fabric consumption, and buyer communication templates.', 'Md. Faisal Ahmed', 160, true, 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=400');

-- Seed Coupons (4 coupons)
INSERT INTO coupons (id, code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, is_active, valid_from, valid_until) VALUES
('e1000001-0000-0000-0000-000000000001', 'WELCOME20', 'Welcome discount — 20% off your first course', 'percentage', 20, 500, 1000, 500, true, now(), now() + interval '90 days'),
('e1000001-0000-0000-0000-000000000002', 'BUNDLE500', 'Flat ৳500 off on orders above ৳2000', 'fixed', 500, 2000, NULL, 200, true, now(), now() + interval '60 days'),
('e1000001-0000-0000-0000-000000000003', 'TEXTILE10', '10% off any textile course', 'percentage', 10, 0, 500, NULL, true, now(), now() + interval '180 days'),
('e1000001-0000-0000-0000-000000000004', 'EBOOK25', '25% off all ebooks', 'percentage', 25, 300, 300, 100, true, now(), now() + interval '30 days');
