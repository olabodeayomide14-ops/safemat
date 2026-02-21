
-- ============================================
-- FIX 1: Security definer functions to break RLS recursion
-- ============================================

CREATE OR REPLACE FUNCTION public.get_patient_ids_for_clinician(_clinician_id uuid)
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT patient_id FROM public.clinician_assignments WHERE clinician_id = _clinician_id $$;

CREATE OR REPLACE FUNCTION public.get_patient_id_for_user(_user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT id FROM public.patients WHERE user_id = _user_id $$;

CREATE OR REPLACE FUNCTION public.get_patient_user_ids_for_hospital_admin(_admin_user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT p.user_id FROM public.patients p JOIN public.hospital_admins ha ON ha.hospital_id = p.hospital_id WHERE ha.user_id = _admin_user_id $$;

CREATE OR REPLACE FUNCTION public.get_clinician_patient_user_ids(_clinician_id uuid)
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT p.user_id FROM public.patients p JOIN public.clinician_assignments ca ON ca.patient_id = p.id WHERE ca.clinician_id = _clinician_id $$;

-- Fix patients policies
DROP POLICY IF EXISTS "Clinicians can view assigned patients" ON public.patients;
CREATE POLICY "Clinicians can view assigned patients" ON public.patients
FOR SELECT USING (has_role(auth.uid(), 'clinician'::app_role) AND id IN (SELECT get_patient_ids_for_clinician(auth.uid())));

-- Fix clinician_assignments policies  
DROP POLICY IF EXISTS "Patients can view own assignments" ON public.clinician_assignments;
CREATE POLICY "Patients can view own assignments" ON public.clinician_assignments
FOR SELECT USING (patient_id IN (SELECT get_patient_id_for_user(auth.uid())));

-- Fix profiles policies
DROP POLICY IF EXISTS "Clinicians can view assigned patient profiles" ON public.profiles;
CREATE POLICY "Clinicians can view assigned patient profiles" ON public.profiles
FOR SELECT USING (has_role(auth.uid(), 'clinician'::app_role) AND user_id IN (SELECT get_clinician_patient_user_ids(auth.uid())));

DROP POLICY IF EXISTS "Hospital admins can view patient profiles" ON public.profiles;
CREATE POLICY "Hospital admins can view patient profiles" ON public.profiles
FOR SELECT USING (
  (has_role(auth.uid(), 'hospital_primary_admin'::app_role) OR has_role(auth.uid(), 'hospital_secondary_admin'::app_role))
  AND user_id IN (SELECT get_patient_user_ids_for_hospital_admin(auth.uid()))
);

-- Fix health_checkins policies
DROP POLICY IF EXISTS "Clinicians can view assigned patient checkins" ON public.health_checkins;
CREATE POLICY "Clinicians can view assigned patient checkins" ON public.health_checkins
FOR SELECT USING (has_role(auth.uid(), 'clinician'::app_role) AND patient_id IN (SELECT get_patient_ids_for_clinician(auth.uid())));

-- Fix vitals policies
DROP POLICY IF EXISTS "Clinicians can view assigned patient vitals" ON public.vitals;
CREATE POLICY "Clinicians can view assigned patient vitals" ON public.vitals
FOR SELECT USING (has_role(auth.uid(), 'clinician'::app_role) AND patient_id IN (SELECT get_patient_ids_for_clinician(auth.uid())));

-- ============================================
-- FIX 2: Patient codes table for doctor-generated enrollment codes
-- ============================================

CREATE TABLE public.patient_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id),
  created_by uuid NOT NULL,
  patient_id uuid REFERENCES public.patients(id),
  used_by uuid,
  used_at timestamp with time zone,
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '7 days'),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.patient_codes ENABLE ROW LEVEL SECURITY;

-- Doctors (secondary admins) can create codes
CREATE POLICY "Doctors can create codes" ON public.patient_codes
FOR INSERT WITH CHECK (has_role(auth.uid(), 'hospital_secondary_admin'::app_role) AND auth.uid() = created_by);

-- Doctors can view their codes
CREATE POLICY "Doctors can view own codes" ON public.patient_codes
FOR SELECT USING (auth.uid() = created_by);

-- Patients can view/use codes (for validation during signup)
CREATE POLICY "Anyone authenticated can validate codes" ON public.patient_codes
FOR SELECT USING (true);

-- Patients can update code to mark as used
CREATE POLICY "Users can claim codes" ON public.patient_codes
FOR UPDATE USING (used_by IS NULL OR used_by = auth.uid());

-- Operators can view all codes
CREATE POLICY "Operators can manage codes" ON public.patient_codes
FOR ALL USING (has_role(auth.uid(), 'operator'::app_role));

-- Primary admins can view hospital codes
CREATE POLICY "Primary admins can view hospital codes" ON public.patient_codes
FOR SELECT USING (has_role(auth.uid(), 'hospital_primary_admin'::app_role));
