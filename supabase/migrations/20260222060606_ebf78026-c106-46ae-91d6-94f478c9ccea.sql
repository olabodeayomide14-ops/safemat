-- Allow doctors to delete their own unused codes
CREATE POLICY "Doctors can delete own unused codes"
ON public.patient_codes FOR DELETE
USING (
  has_role(auth.uid(), 'hospital_secondary_admin'::app_role) 
  AND auth.uid() = created_by 
  AND used_by IS NULL
);