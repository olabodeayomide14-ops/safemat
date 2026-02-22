
-- Fix: Add UNIQUE constraint on patients.user_id to allow upsert during onboarding
-- First remove any duplicate patient records (keep the latest)
DELETE FROM public.patients p1
USING public.patients p2
WHERE p1.user_id = p2.user_id
AND p1.created_at < p2.created_at;

-- Add unique constraint if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'patients_user_id_key'
  ) THEN
    ALTER TABLE public.patients ADD CONSTRAINT patients_user_id_key UNIQUE (user_id);
  END IF;
END $$;
