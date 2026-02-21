
-- Add detailed registration fields to hospitals
ALTER TABLE public.hospitals 
  ADD COLUMN IF NOT EXISTS registration_number text,
  ADD COLUMN IF NOT EXISTS license_number text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS website text,
  ADD COLUMN IF NOT EXISTS contact_person_name text,
  ADD COLUMN IF NOT EXISTS contact_person_phone text,
  ADD COLUMN IF NOT EXISTS num_beds integer,
  ADD COLUMN IF NOT EXISTS hospital_type text DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS terms_accepted boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS terms_accepted_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS rejection_reason text;

-- Create clinician_profiles table for HIPAA-compliant clinician data, approval workflow, and ratings
CREATE TABLE public.clinician_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  license_number text NOT NULL,
  specialization text NOT NULL,
  years_experience integer DEFAULT 0,
  medical_school text,
  graduation_year integer,
  hipaa_certification text,
  hospital_affiliation text,
  hospital_superior_name text NOT NULL,
  hospital_superior_phone text NOT NULL,
  hospital_superior_email text,
  bio text,
  approval_status text NOT NULL DEFAULT 'pending',
  rejection_reason text,
  approved_at timestamp with time zone,
  approved_by uuid,
  rating_score numeric(3,2) DEFAULT 0.00,
  total_conversations integer DEFAULT 0,
  successful_conversations integer DEFAULT 0,
  avg_response_time_minutes numeric(8,2) DEFAULT 0.00,
  terms_accepted boolean DEFAULT false,
  terms_accepted_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on clinician_profiles
ALTER TABLE public.clinician_profiles ENABLE ROW LEVEL SECURITY;

-- Clinicians can view and update their own profile
CREATE POLICY "Clinicians can view own profile"
  ON public.clinician_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Clinicians can update own profile"
  ON public.clinician_profiles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Clinicians can insert own profile"
  ON public.clinician_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Operators can manage all clinician profiles
CREATE POLICY "Operators can manage clinician profiles"
  ON public.clinician_profiles FOR ALL
  USING (has_role(auth.uid(), 'operator'));

-- Hospital admins can view clinician profiles (for their assigned clinicians)
CREATE POLICY "Hospital admins can view clinician profiles"
  ON public.clinician_profiles FOR SELECT
  USING (has_role(auth.uid(), 'hospital_primary_admin') OR has_role(auth.uid(), 'hospital_secondary_admin'));

-- Trigger for updated_at
CREATE TRIGGER update_clinician_profiles_updated_at
  BEFORE UPDATE ON public.clinician_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
