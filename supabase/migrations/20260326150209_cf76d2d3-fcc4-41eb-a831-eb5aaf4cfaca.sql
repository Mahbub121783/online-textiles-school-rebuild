-- Allow authenticated users to read active payment gateways for checkout
CREATE POLICY "Authenticated users can view active gateways"
  ON public.payment_gateways
  FOR SELECT
  TO authenticated
  USING (is_active = true);