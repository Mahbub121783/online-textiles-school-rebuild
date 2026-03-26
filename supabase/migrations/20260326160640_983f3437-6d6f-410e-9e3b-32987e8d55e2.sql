-- Data repair: Insert missing order_items for existing orders
-- Auto-matched based on order totals vs product prices

-- Order 48c59694 (total=999, user=87fa4a1d, pending): Best match = 2 ebooks: Weaving Calculations (400) + Dyeing Recipe Book (599) = 999
INSERT INTO order_items (order_id, item_id, item_type, price) VALUES
  ('48c59694-a40b-4536-9309-142c680f342a', 'd1000001-0000-0000-0000-000000000002', 'ebook', 400),
  ('48c59694-a40b-4536-9309-142c680f342a', 'd1000001-0000-0000-0000-000000000003', 'ebook', 599)
ON CONFLICT DO NOTHING;

-- Order e537a071 (total=1999, user=87fa4a1d, pending): Match = Textile Merchandising & Costing (discount_price=1999)
INSERT INTO order_items (order_id, item_id, item_type, price) VALUES
  ('e537a071-813d-4d75-b0ec-8fef4a768f55', 'a1000001-0000-0000-0000-000000000007', 'course', 1999)
ON CONFLICT DO NOTHING;

-- Order 902141be (total=999, user=b326f9e2, completed): Same match as first = 2 ebooks
INSERT INTO order_items (order_id, item_id, item_type, price) VALUES
  ('902141be-90c4-44fd-ae8c-3d085f8b65ea', 'd1000001-0000-0000-0000-000000000002', 'ebook', 400),
  ('902141be-90c4-44fd-ae8c-3d085f8b65ea', 'd1000001-0000-0000-0000-000000000003', 'ebook', 599)
ON CONFLICT DO NOTHING;

-- Order 0272f9d6 (total=1999, user=b326f9e2, completed): Match = Textile Merchandising & Costing
INSERT INTO order_items (order_id, item_id, item_type, price) VALUES
  ('0272f9d6-d0b1-49e5-b626-72f31a806bc1', 'a1000001-0000-0000-0000-000000000007', 'course', 1999)
ON CONFLICT DO NOTHING;

-- Create enrollments for completed course orders
INSERT INTO enrollments (user_id, course_id, payment_id) VALUES
  ('b326f9e2-d86e-49ad-b6fe-7c8c72e2d7f9', 'a1000001-0000-0000-0000-000000000007', '0272f9d6-d0b1-49e5-b626-72f31a806bc1')
ON CONFLICT DO NOTHING;