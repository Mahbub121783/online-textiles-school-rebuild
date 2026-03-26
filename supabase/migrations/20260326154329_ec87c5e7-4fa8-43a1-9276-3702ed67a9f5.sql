-- Allow admins to insert enrollments for any user (order approval flow)
CREATE POLICY "Admins can insert enrollments"
ON public.enrollments FOR INSERT
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role)
);

-- Allow admins to view all invoices (for order management)
DROP POLICY IF EXISTS "Users view own invoices" ON public.invoices;
CREATE POLICY "Users and admins view invoices"
ON public.invoices FOR SELECT
TO public
USING (
  auth.uid() = user_id 
  OR has_role(auth.uid(), 'admin'::app_role) 
  OR has_role(auth.uid(), 'super_admin'::app_role)
);