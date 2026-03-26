-- Drop the restrictive policy and create one that allows reading all gateways
-- Students need to see send money details even for gateways not marked "active" 
-- (admin may use active only for merchant API mode)
DROP POLICY IF EXISTS "Authenticated users can view active gateways" ON public.payment_gateways;

CREATE POLICY "Authenticated users can view gateways"
  ON public.payment_gateways
  FOR SELECT
  TO authenticated
  USING (true);