ALTER TABLE cloudinary_accounts ALTER COLUMN upload_preset SET DEFAULT '_unused';

DROP POLICY IF EXISTS "Authenticated read cloudinary accounts" ON cloudinary_accounts;

CREATE POLICY "Admins and instructors read cloudinary accounts" ON cloudinary_accounts 
  FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role) 
    OR has_role(auth.uid(), 'super_admin'::app_role) 
    OR has_role(auth.uid(), 'instructor'::app_role)
  );