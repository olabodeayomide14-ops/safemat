
-- Add hospital approval status
ALTER TABLE public.hospitals ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending';
ALTER TABLE public.hospitals ADD COLUMN IF NOT EXISTS submitted_by uuid;
ALTER TABLE public.hospitals ADD COLUMN IF NOT EXISTS approved_at timestamp with time zone;
ALTER TABLE public.hospitals ADD COLUMN IF NOT EXISTS approved_by uuid;

-- Clinician assignments (links clinicians to patients)
CREATE TABLE public.clinician_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinician_id uuid NOT NULL,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  hospital_id uuid REFERENCES public.hospitals(id),
  assigned_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(clinician_id, patient_id)
);
ALTER TABLE public.clinician_assignments ENABLE ROW LEVEL SECURITY;

-- Chat messages (1:1 between patient and clinician)
CREATE TABLE public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  receiver_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  read_at timestamp with time zone
);
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- Chat credit usage tracking
CREATE TABLE public.chat_credit_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  month_year text NOT NULL,
  messages_used integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(patient_id, month_year)
);
ALTER TABLE public.chat_credit_usage ENABLE ROW LEVEL SECURITY;

-- Call usage tracking
CREATE TABLE public.call_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  clinician_id uuid NOT NULL,
  call_type text NOT NULL DEFAULT 'voice',
  duration_seconds integer,
  month_year text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.call_usage ENABLE ROW LEVEL SECURITY;

-- Enable realtime for chat
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;

-- RLS: clinician_assignments
CREATE POLICY "Clinicians can view own assignments" ON public.clinician_assignments
  FOR SELECT USING (has_role(auth.uid(), 'clinician') AND clinician_id = auth.uid());

CREATE POLICY "Hospital admins can manage assignments" ON public.clinician_assignments
  FOR ALL USING (has_role(auth.uid(), 'hospital_primary_admin') OR has_role(auth.uid(), 'hospital_secondary_admin'));

CREATE POLICY "Patients can view own assignments" ON public.clinician_assignments
  FOR SELECT USING (patient_id IN (SELECT id FROM public.patients WHERE user_id = auth.uid()));

CREATE POLICY "Operators can manage assignments" ON public.clinician_assignments
  FOR ALL USING (has_role(auth.uid(), 'operator'));

-- RLS: chat_messages
CREATE POLICY "Users can view own messages" ON public.chat_messages
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can send messages" ON public.chat_messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- RLS: chat_credit_usage
CREATE POLICY "Users can manage own credits" ON public.chat_credit_usage
  FOR ALL USING (auth.uid() = user_id);

-- RLS: call_usage
CREATE POLICY "Users can manage own calls" ON public.call_usage
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Clinicians can view their calls" ON public.call_usage
  FOR SELECT USING (auth.uid() = clinician_id);

-- RLS: Operator policies for existing tables
CREATE POLICY "Operators can view all hospitals" ON public.hospitals
  FOR ALL USING (has_role(auth.uid(), 'operator'));

CREATE POLICY "Operators can view all patients" ON public.patients
  FOR SELECT USING (has_role(auth.uid(), 'operator'));

CREATE POLICY "Operators can manage user_roles" ON public.user_roles
  FOR ALL USING (has_role(auth.uid(), 'operator'));

CREATE POLICY "Operators can view all profiles" ON public.profiles
  FOR SELECT USING (has_role(auth.uid(), 'operator'));

CREATE POLICY "Operators can view hospital_admins" ON public.hospital_admins
  FOR ALL USING (has_role(auth.uid(), 'operator'));

-- Clinicians can view assigned patient profiles
CREATE POLICY "Clinicians can view assigned patient profiles" ON public.profiles
  FOR SELECT USING (
    has_role(auth.uid(), 'clinician') AND
    user_id IN (
      SELECT p.user_id FROM public.patients p
      JOIN public.clinician_assignments ca ON ca.patient_id = p.id
      WHERE ca.clinician_id = auth.uid()
    )
  );

-- Clinicians can view assigned patients
CREATE POLICY "Clinicians can view assigned patients" ON public.patients
  FOR SELECT USING (
    has_role(auth.uid(), 'clinician') AND
    id IN (SELECT patient_id FROM public.clinician_assignments WHERE clinician_id = auth.uid())
  );

-- Clinicians can view assigned patient checkins
CREATE POLICY "Clinicians can view assigned patient checkins" ON public.health_checkins
  FOR SELECT USING (
    has_role(auth.uid(), 'clinician') AND
    patient_id IN (SELECT patient_id FROM public.clinician_assignments WHERE clinician_id = auth.uid())
  );

-- Clinicians can view assigned patient vitals
CREATE POLICY "Clinicians can view assigned patient vitals" ON public.vitals
  FOR SELECT USING (
    has_role(auth.uid(), 'clinician') AND
    patient_id IN (SELECT patient_id FROM public.clinician_assignments WHERE clinician_id = auth.uid())
  );

-- Hospital admins can view profiles of patients in their hospital
CREATE POLICY "Hospital admins can view patient profiles" ON public.profiles
  FOR SELECT USING (
    (has_role(auth.uid(), 'hospital_primary_admin') OR has_role(auth.uid(), 'hospital_secondary_admin')) AND
    user_id IN (
      SELECT p.user_id FROM public.patients p
      JOIN public.hospital_admins ha ON ha.hospital_id = p.hospital_id
      WHERE ha.user_id = auth.uid()
    )
  );
