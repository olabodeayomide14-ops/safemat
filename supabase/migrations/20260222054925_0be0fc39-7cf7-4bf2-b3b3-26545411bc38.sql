
-- Drop all existing restrictive policies on patient_codes
DROP POLICY IF EXISTS "Anyone authenticated can validate codes" ON public.patient_codes;
DROP POLICY IF EXISTS "Doctors can create codes" ON public.patient_codes;
DROP POLICY IF EXISTS "Doctors can view own codes" ON public.patient_codes;
DROP POLICY IF EXISTS "Operators can manage codes" ON public.patient_codes;
DROP POLICY IF EXISTS "Primary admins can view hospital codes" ON public.patient_codes;
DROP POLICY IF EXISTS "Users can claim codes" ON public.patient_codes;

-- Recreate as PERMISSIVE policies
CREATE POLICY "Anyone can validate codes"
ON public.patient_codes FOR SELECT
USING (true);

CREATE POLICY "Doctors can create codes"
ON public.patient_codes FOR INSERT
WITH CHECK (has_role(auth.uid(), 'hospital_secondary_admin'::app_role) AND auth.uid() = created_by);

CREATE POLICY "Users can claim codes"
ON public.patient_codes FOR UPDATE
USING ((used_by IS NULL) OR (used_by = auth.uid()));

CREATE POLICY "Operators can manage codes"
ON public.patient_codes FOR ALL
USING (has_role(auth.uid(), 'operator'::app_role));
