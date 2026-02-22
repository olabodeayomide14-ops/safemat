
-- Remove the overly permissive INSERT policy on call_recordings
-- Only the twilio-webhook edge function (using service role key) should insert recordings
DROP POLICY IF EXISTS "Authenticated can insert recordings" ON public.call_recordings;
