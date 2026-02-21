
-- ============================================================
-- FIX: Convert ALL restrictive RLS policies to PERMISSIVE
-- and add missing INSERT policies for signup flows
-- ============================================================

-- ========== user_roles ==========
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Operators can manage user_roles" ON public.user_roles;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own role" ON public.user_roles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Operators can manage user_roles" ON public.user_roles FOR ALL USING (has_role(auth.uid(), 'operator'::app_role));

-- ========== profiles ==========
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Operators can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Clinicians can view assigned patient profiles" ON public.profiles;
DROP POLICY IF EXISTS "Hospital admins can view patient profiles" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Operators can view all profiles" ON public.profiles FOR SELECT USING (has_role(auth.uid(), 'operator'::app_role));
CREATE POLICY "Clinicians can view assigned patient profiles" ON public.profiles FOR SELECT USING (has_role(auth.uid(), 'clinician'::app_role) AND user_id IN (SELECT p.user_id FROM patients p JOIN clinician_assignments ca ON ca.patient_id = p.id WHERE ca.clinician_id = auth.uid()));
CREATE POLICY "Hospital admins can view patient profiles" ON public.profiles FOR SELECT USING ((has_role(auth.uid(), 'hospital_primary_admin'::app_role) OR has_role(auth.uid(), 'hospital_secondary_admin'::app_role)) AND user_id IN (SELECT p.user_id FROM patients p JOIN hospital_admins ha ON ha.hospital_id = p.hospital_id WHERE ha.user_id = auth.uid()));

-- ========== patients ==========
DROP POLICY IF EXISTS "Patients can view own record" ON public.patients;
DROP POLICY IF EXISTS "Patients can insert own record" ON public.patients;
DROP POLICY IF EXISTS "Patients can update own record" ON public.patients;
DROP POLICY IF EXISTS "Clinicians can view assigned patients" ON public.patients;
DROP POLICY IF EXISTS "Hospital admins can view their patients" ON public.patients;
DROP POLICY IF EXISTS "Operators can view all patients" ON public.patients;
DROP POLICY IF EXISTS "Secondary admins can enroll patients" ON public.patients;
CREATE POLICY "Patients can view own record" ON public.patients FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Patients can insert own record" ON public.patients FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Patients can update own record" ON public.patients FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Clinicians can view assigned patients" ON public.patients FOR SELECT USING (has_role(auth.uid(), 'clinician'::app_role) AND id IN (SELECT patient_id FROM clinician_assignments WHERE clinician_id = auth.uid()));
CREATE POLICY "Hospital admins can view their patients" ON public.patients FOR SELECT USING (has_role(auth.uid(), 'hospital_primary_admin'::app_role) OR has_role(auth.uid(), 'hospital_secondary_admin'::app_role));
CREATE POLICY "Operators can view all patients" ON public.patients FOR SELECT USING (has_role(auth.uid(), 'operator'::app_role));
CREATE POLICY "Secondary admins can enroll patients" ON public.patients FOR INSERT WITH CHECK (has_role(auth.uid(), 'hospital_secondary_admin'::app_role));

-- ========== ai_question_usage ==========
DROP POLICY IF EXISTS "Users can manage own AI usage" ON public.ai_question_usage;
CREATE POLICY "Users can manage own AI usage" ON public.ai_question_usage FOR ALL USING (auth.uid() = user_id);

-- ========== call_usage ==========
DROP POLICY IF EXISTS "Clinicians can view their calls" ON public.call_usage;
DROP POLICY IF EXISTS "Users can manage own calls" ON public.call_usage;
CREATE POLICY "Clinicians can view their calls" ON public.call_usage FOR SELECT USING (auth.uid() = clinician_id);
CREATE POLICY "Users can manage own calls" ON public.call_usage FOR ALL USING (auth.uid() = user_id);

-- ========== chat_credit_usage ==========
DROP POLICY IF EXISTS "Users can manage own credits" ON public.chat_credit_usage;
CREATE POLICY "Users can manage own credits" ON public.chat_credit_usage FOR ALL USING (auth.uid() = user_id);

-- ========== chat_messages ==========
DROP POLICY IF EXISTS "Users can send messages" ON public.chat_messages;
DROP POLICY IF EXISTS "Users can view own messages" ON public.chat_messages;
CREATE POLICY "Users can send messages" ON public.chat_messages FOR INSERT WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "Users can view own messages" ON public.chat_messages FOR SELECT USING ((auth.uid() = sender_id) OR (auth.uid() = receiver_id));

-- ========== clinician_assignments ==========
DROP POLICY IF EXISTS "Clinicians can view own assignments" ON public.clinician_assignments;
DROP POLICY IF EXISTS "Hospital admins can manage assignments" ON public.clinician_assignments;
DROP POLICY IF EXISTS "Operators can manage assignments" ON public.clinician_assignments;
DROP POLICY IF EXISTS "Patients can view own assignments" ON public.clinician_assignments;
CREATE POLICY "Clinicians can view own assignments" ON public.clinician_assignments FOR SELECT USING (has_role(auth.uid(), 'clinician'::app_role) AND clinician_id = auth.uid());
CREATE POLICY "Hospital admins can manage assignments" ON public.clinician_assignments FOR ALL USING (has_role(auth.uid(), 'hospital_primary_admin'::app_role) OR has_role(auth.uid(), 'hospital_secondary_admin'::app_role));
CREATE POLICY "Operators can manage assignments" ON public.clinician_assignments FOR ALL USING (has_role(auth.uid(), 'operator'::app_role));
CREATE POLICY "Patients can view own assignments" ON public.clinician_assignments FOR SELECT USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- ========== clinician_profiles ==========
DROP POLICY IF EXISTS "Clinicians can insert own profile" ON public.clinician_profiles;
DROP POLICY IF EXISTS "Clinicians can update own profile" ON public.clinician_profiles;
DROP POLICY IF EXISTS "Clinicians can view own profile" ON public.clinician_profiles;
DROP POLICY IF EXISTS "Hospital admins can view clinician profiles" ON public.clinician_profiles;
DROP POLICY IF EXISTS "Operators can manage clinician profiles" ON public.clinician_profiles;
CREATE POLICY "Clinicians can insert own profile" ON public.clinician_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Clinicians can update own profile" ON public.clinician_profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Clinicians can view own profile" ON public.clinician_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Hospital admins can view clinician profiles" ON public.clinician_profiles FOR SELECT USING (has_role(auth.uid(), 'hospital_primary_admin'::app_role) OR has_role(auth.uid(), 'hospital_secondary_admin'::app_role));
CREATE POLICY "Operators can manage clinician profiles" ON public.clinician_profiles FOR ALL USING (has_role(auth.uid(), 'operator'::app_role));

-- ========== community_messages ==========
DROP POLICY IF EXISTS "Authenticated can view messages" ON public.community_messages;
DROP POLICY IF EXISTS "Users can insert own messages" ON public.community_messages;
CREATE POLICY "Authenticated can view messages" ON public.community_messages FOR SELECT USING (true);
CREATE POLICY "Users can insert own messages" ON public.community_messages FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ========== health_checkins ==========
DROP POLICY IF EXISTS "Clinicians can view assigned patient checkins" ON public.health_checkins;
DROP POLICY IF EXISTS "Patients can manage own checkins" ON public.health_checkins;
CREATE POLICY "Clinicians can view assigned patient checkins" ON public.health_checkins FOR SELECT USING (has_role(auth.uid(), 'clinician'::app_role) AND patient_id IN (SELECT patient_id FROM clinician_assignments WHERE clinician_id = auth.uid()));
CREATE POLICY "Patients can manage own checkins" ON public.health_checkins FOR ALL USING (auth.uid() = user_id);

-- ========== hospital_admins ==========
DROP POLICY IF EXISTS "Admins can view own hospital admin record" ON public.hospital_admins;
DROP POLICY IF EXISTS "Operators can view hospital_admins" ON public.hospital_admins;
DROP POLICY IF EXISTS "Primary admins can manage hospital admins" ON public.hospital_admins;
DROP POLICY IF EXISTS "Secondary admins can view their records" ON public.hospital_admins;
CREATE POLICY "Admins can view own hospital admin record" ON public.hospital_admins FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own hospital admin record" ON public.hospital_admins FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Operators can view hospital_admins" ON public.hospital_admins FOR ALL USING (has_role(auth.uid(), 'operator'::app_role));
CREATE POLICY "Primary admins can manage hospital admins" ON public.hospital_admins FOR ALL USING (has_role(auth.uid(), 'hospital_primary_admin'::app_role));
CREATE POLICY "Secondary admins can view their records" ON public.hospital_admins FOR SELECT USING (auth.uid() = user_id);

-- ========== hospitals ==========
DROP POLICY IF EXISTS "Authenticated users can view hospitals" ON public.hospitals;
DROP POLICY IF EXISTS "Operators can view all hospitals" ON public.hospitals;
DROP POLICY IF EXISTS "Primary admins can manage hospitals" ON public.hospitals;
CREATE POLICY "Authenticated users can view hospitals" ON public.hospitals FOR SELECT USING (true);
CREATE POLICY "Users can submit hospitals" ON public.hospitals FOR INSERT WITH CHECK (auth.uid() = submitted_by);
CREATE POLICY "Operators can view all hospitals" ON public.hospitals FOR ALL USING (has_role(auth.uid(), 'operator'::app_role));
CREATE POLICY "Primary admins can manage hospitals" ON public.hospitals FOR ALL USING (has_role(auth.uid(), 'hospital_primary_admin'::app_role));

-- ========== medications ==========
DROP POLICY IF EXISTS "Patients can manage own medications" ON public.medications;
CREATE POLICY "Patients can manage own medications" ON public.medications FOR ALL USING (auth.uid() = user_id);

-- ========== vitals ==========
DROP POLICY IF EXISTS "Clinicians can view assigned patient vitals" ON public.vitals;
DROP POLICY IF EXISTS "Patients can manage own vitals" ON public.vitals;
CREATE POLICY "Clinicians can view assigned patient vitals" ON public.vitals FOR SELECT USING (has_role(auth.uid(), 'clinician'::app_role) AND patient_id IN (SELECT patient_id FROM clinician_assignments WHERE clinician_id = auth.uid()));
CREATE POLICY "Patients can manage own vitals" ON public.vitals FOR ALL USING (auth.uid() = user_id);
