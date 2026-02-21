
-- Add community display name to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS community_display_name text;

-- Create call_recordings table for Twilio recordings/transcriptions
CREATE TABLE public.call_recordings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_usage_id uuid REFERENCES public.call_usage(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.patients(id),
  clinician_id uuid NOT NULL,
  recording_url text,
  recording_sid text,
  transcription text,
  duration_seconds integer,
  call_type text NOT NULL DEFAULT 'voice',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  review_notes text
);

ALTER TABLE public.call_recordings ENABLE ROW LEVEL SECURITY;

-- Operators can view all recordings for compliance review
CREATE POLICY "Operators can manage recordings"
  ON public.call_recordings FOR ALL
  USING (has_role(auth.uid(), 'operator'::app_role));

-- Clinicians can view their own recordings
CREATE POLICY "Clinicians can view own recordings"
  ON public.call_recordings FOR SELECT
  USING (auth.uid() = clinician_id);

-- Patients can view their own recordings
CREATE POLICY "Patients can view own recordings"
  ON public.call_recordings FOR SELECT
  USING (patient_id IN (SELECT get_patient_id_for_user(auth.uid())));

-- System inserts via edge function (service role)
CREATE POLICY "Authenticated can insert recordings"
  ON public.call_recordings FOR INSERT
  WITH CHECK (true);
