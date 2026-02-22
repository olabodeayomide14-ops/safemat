
-- Allow operators to delete community messages for moderation
CREATE POLICY "Operators can delete community messages"
ON public.community_messages
FOR DELETE
USING (public.has_role(auth.uid(), 'operator'::app_role));
