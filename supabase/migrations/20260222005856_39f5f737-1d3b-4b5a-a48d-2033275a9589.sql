
-- Push notification subscriptions (browser Web Push)
CREATE TABLE public.push_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, endpoint)
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own subscriptions"
ON public.push_subscriptions FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Notification preferences per user
CREATE TABLE public.notification_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  -- Patient notifications
  medication_reminder BOOLEAN NOT NULL DEFAULT true,
  checkin_reminder BOOLEAN NOT NULL DEFAULT true,
  community_message BOOLEAN NOT NULL DEFAULT true,
  doctor_message BOOLEAN NOT NULL DEFAULT true,
  appointment_alert BOOLEAN NOT NULL DEFAULT true,
  -- Clinician notifications
  patient_assigned BOOLEAN NOT NULL DEFAULT true,
  patient_alert BOOLEAN NOT NULL DEFAULT true,
  patient_message BOOLEAN NOT NULL DEFAULT true,
  -- Hospital admin notifications
  clinician_approval BOOLEAN NOT NULL DEFAULT true,
  patient_enrolled BOOLEAN NOT NULL DEFAULT true,
  -- Operator notifications
  hospital_approval BOOLEAN NOT NULL DEFAULT true,
  clinician_pending BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own preferences"
ON public.notification_preferences FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_notification_preferences_updated_at
BEFORE UPDATE ON public.notification_preferences
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
