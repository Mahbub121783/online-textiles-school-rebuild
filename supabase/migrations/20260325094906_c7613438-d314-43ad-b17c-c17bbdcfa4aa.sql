
INSERT INTO public.categories (name, slug, sort_order) VALUES
('Spinning', 'spinning', 1),
('Weaving', 'weaving', 2),
('Dyeing & Finishing', 'dyeing-finishing', 3),
('Knitting', 'knitting', 4),
('Garments Technology', 'garments-technology', 5),
('Quality Control', 'quality-control', 6),
('Textile Management', 'textile-management', 7),
('Yarn Technology', 'yarn-technology', 8),
('Merchandising', 'merchandising', 9),
('CAD/CAM', 'cad-cam', 10)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.hero_slides (title, subtitle, cta_text, cta_link, secondary_cta_text, secondary_cta_link, sort_order) VALUES
('Master Textile Engineering Online', 'Join thousands of learners building careers in the textile industry.', 'Explore Courses', '/courses', 'Free Demo Class', '#demo', 1),
('Learn from Industry Experts', 'Comprehensive courses from professionals with 10+ years of experience.', 'Browse Categories', '/courses', 'Become an Instructor', '/become-instructor', 2),
('Get Certified, Get Hired', 'Earn industry-recognized certificates. Build your textile career.', 'Start Learning', '/auth/register', 'View eBooks', '/ebooks', 3);

INSERT INTO public.site_settings (key, value) VALUES
('announcement_text', 'Welcome to Online Textile School! New courses launching every week.'),
('phone', '+8801721001923'),
('email', 'info@onlinetextileschool.com')
ON CONFLICT (key) DO NOTHING;
