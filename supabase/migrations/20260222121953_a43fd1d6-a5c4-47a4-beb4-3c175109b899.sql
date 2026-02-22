
-- =============================================
-- SECURITY FIX: patient_codes public exposure
-- =============================================

-- Drop the overly permissive public SELECT policy
DROP POLICY IF EXISTS "Anyone can validate codes" ON public.patient_codes;

-- Create secure validation function
CREATE OR REPLACE FUNCTION public.validate_enrollment_code(_code text)
RETURNS TABLE(is_valid boolean, hospital_id uuid, code_id uuid) 
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT 
    (expires_at > now() AND used_by IS NULL) as is_valid,
    hospital_id,
    id as code_id
  FROM patient_codes 
  WHERE code = upper(_code)
  LIMIT 1;
$$;

-- Restrict SELECT to authorized users only
CREATE POLICY "Doctors view own codes"
ON public.patient_codes FOR SELECT
TO authenticated
USING (created_by = auth.uid());

CREATE POLICY "Patients view own used codes"
ON public.patient_codes FOR SELECT
TO authenticated
USING (used_by = auth.uid());

CREATE POLICY "Hospital admins view hospital codes"
ON public.patient_codes FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'hospital_primary_admin'::app_role) 
  AND hospital_id IN (SELECT hospital_id FROM hospital_admins WHERE user_id = auth.uid())
);

-- =============================================
-- APPOINTMENTS TABLE
-- =============================================
CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id),
  user_id uuid NOT NULL,
  title text NOT NULL DEFAULT 'Check-up',
  appointment_date timestamptz NOT NULL,
  location text,
  notes text,
  status text NOT NULL DEFAULT 'upcoming',
  auto_scheduled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients manage own appointments"
ON public.appointments FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Clinicians view assigned patient appointments"
ON public.appointments FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'clinician'::app_role) 
  AND patient_id IN (SELECT get_patient_ids_for_clinician(auth.uid()))
);

CREATE TRIGGER update_appointments_updated_at
BEFORE UPDATE ON public.appointments
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- GAMIFICATION: Points Ledger
-- =============================================
CREATE TABLE public.points_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  patient_id uuid NOT NULL REFERENCES public.patients(id),
  points integer NOT NULL,
  reason text NOT NULL,
  reference_type text,
  reference_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.points_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients manage own points"
ON public.points_ledger FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Operators view all points"
ON public.points_ledger FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'operator'::app_role));

-- =============================================
-- REWARDS CATALOG
-- =============================================
CREATE TABLE public.rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  points_required integer NOT NULL,
  reward_type text NOT NULL DEFAULT 'digital',
  delivery_timeline text,
  is_active boolean NOT NULL DEFAULT true,
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view active rewards"
ON public.rewards FOR SELECT
TO authenticated
USING (is_active = true);

CREATE POLICY "Operators manage rewards"
ON public.rewards FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'operator'::app_role));

-- =============================================
-- REWARD REDEMPTIONS
-- =============================================
CREATE TABLE public.reward_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  patient_id uuid NOT NULL REFERENCES public.patients(id),
  reward_id uuid NOT NULL REFERENCES public.rewards(id),
  points_spent integer NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  digital_code text,
  shipping_status text,
  created_at timestamptz NOT NULL DEFAULT now(),
  fulfilled_at timestamptz
);

ALTER TABLE public.reward_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients manage own redemptions"
ON public.reward_redemptions FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Operators manage all redemptions"
ON public.reward_redemptions FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'operator'::app_role));

-- =============================================
-- POINT GIFTING
-- =============================================
CREATE TABLE public.point_gifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_user_id uuid NOT NULL,
  receiver_user_id uuid NOT NULL,
  points integer NOT NULL,
  month_year text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.point_gifts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own gifts"
ON public.point_gifts FOR ALL
TO authenticated
USING (auth.uid() = sender_user_id OR auth.uid() = receiver_user_id)
WITH CHECK (auth.uid() = sender_user_id);

-- =============================================
-- SUBSCRIPTIONS
-- =============================================
CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  patient_id uuid NOT NULL REFERENCES public.patients(id),
  plan_type text NOT NULL DEFAULT 'free_trial',
  ai_credits_remaining integer NOT NULL DEFAULT 10,
  call_credits_remaining integer NOT NULL DEFAULT 1,
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients manage own subscription"
ON public.subscriptions FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Operators manage subscriptions"
ON public.subscriptions FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'operator'::app_role));

CREATE TRIGGER update_subscriptions_updated_at
BEFORE UPDATE ON public.subscriptions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- ESCALATIONS
-- =============================================
CREATE TABLE public.escalations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id),
  clinician_id uuid NOT NULL,
  risk_tier integer NOT NULL DEFAULT 1,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  enrolling_doctor_id uuid,
  enrolling_doctor_notified_at timestamptz,
  enrolling_doctor_responded_at timestamptz,
  hospital_team_notified_at timestamptz,
  resolved_at timestamptz,
  resolved_by uuid,
  resolution_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.escalations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clinicians manage own escalations"
ON public.escalations FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'clinician'::app_role) AND clinician_id = auth.uid())
WITH CHECK (has_role(auth.uid(), 'clinician'::app_role) AND clinician_id = auth.uid());

CREATE POLICY "Operators manage all escalations"
ON public.escalations FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'operator'::app_role));

CREATE POLICY "Hospital admins view escalations"
ON public.escalations FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'hospital_primary_admin'::app_role) 
  OR has_role(auth.uid(), 'hospital_secondary_admin'::app_role)
);

CREATE POLICY "Enrolling doctors view their escalations"
ON public.escalations FOR SELECT
TO authenticated
USING (enrolling_doctor_id = auth.uid());

CREATE TRIGGER update_escalations_updated_at
BEFORE UPDATE ON public.escalations
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- COMMUNITY ENHANCEMENTS: Likes & Follows
-- =============================================
CREATE TABLE public.community_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, post_id)
);

ALTER TABLE public.community_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own likes"
ON public.community_likes FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Anyone authenticated can view likes"
ON public.community_likes FOR SELECT
TO authenticated
USING (true);

CREATE TABLE public.community_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL,
  following_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(follower_id, following_id)
);

ALTER TABLE public.community_follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own follows"
ON public.community_follows FOR ALL
TO authenticated
USING (auth.uid() = follower_id)
WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Anyone authenticated can view follows"
ON public.community_follows FOR SELECT
TO authenticated
USING (true);

-- Community notifications table
CREATE TABLE public.community_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  post_id uuid REFERENCES public.community_posts(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.community_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own notifications"
ON public.community_notifications FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- =============================================
-- GAMIFICATION: Streaks tracking
-- =============================================
CREATE TABLE public.streaks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  patient_id uuid NOT NULL REFERENCES public.patients(id),
  streak_type text NOT NULL,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  last_activity_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, streak_type)
);

ALTER TABLE public.streaks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients manage own streaks"
ON public.streaks FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_streaks_updated_at
BEFORE UPDATE ON public.streaks
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.escalations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.community_notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.community_likes;
