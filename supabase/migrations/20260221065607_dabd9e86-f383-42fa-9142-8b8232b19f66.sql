
-- Add operator role to enum (standalone transaction)
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'operator';
