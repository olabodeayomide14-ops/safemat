
-- Fix overly permissive insert policy on call_recordings
DROP POLICY IF EXISTS "Authenticated can insert recordings" ON public.call_recordings;

-- Only authenticated users can insert (edge functions use service role anyway)
CREATE POLICY "Authenticated can insert recordings"
  ON public.call_recordings FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Restrict all other call_recordings policies to authenticated
DROP POLICY IF EXISTS "Operators can manage recordings" ON public.call_recordings;
CREATE POLICY "Operators can manage recordings"
  ON public.call_recordings FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'operator'::app_role));

DROP POLICY IF EXISTS "Clinicians can view own recordings" ON public.call_recordings;
CREATE POLICY "Clinicians can view own recordings"
  ON public.call_recordings FOR SELECT
  TO authenticated
  USING (auth.uid() = clinician_id);

DROP POLICY IF EXISTS "Patients can view own recordings" ON public.call_recordings;
CREATE POLICY "Patients can view own recordings"
  ON public.call_recordings FOR SELECT
  TO authenticated
  USING (patient_id IN (SELECT get_patient_id_for_user(auth.uid())));
