
-- Create education_articles table for operator-managed weekly content
CREATE TABLE public.education_articles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  summary TEXT,
  pregnancy_week INTEGER NOT NULL CHECK (pregnancy_week >= 1 AND pregnancy_week <= 42),
  category TEXT NOT NULL DEFAULT 'general',
  image_url TEXT,
  external_link TEXT,
  published BOOLEAN NOT NULL DEFAULT false,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.education_articles ENABLE ROW LEVEL SECURITY;

-- Operators can manage all articles
CREATE POLICY "Operators can manage articles"
ON public.education_articles
FOR ALL
USING (has_role(auth.uid(), 'operator'::app_role));

-- Authenticated patients can view published articles
CREATE POLICY "Patients can view published articles"
ON public.education_articles
FOR SELECT
USING (published = true AND has_role(auth.uid(), 'patient'::app_role));

-- Clinicians can view published articles
CREATE POLICY "Clinicians can view published articles"
ON public.education_articles
FOR SELECT
USING (published = true AND has_role(auth.uid(), 'clinician'::app_role));

-- Trigger for updated_at
CREATE TRIGGER update_education_articles_updated_at
BEFORE UPDATE ON public.education_articles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
