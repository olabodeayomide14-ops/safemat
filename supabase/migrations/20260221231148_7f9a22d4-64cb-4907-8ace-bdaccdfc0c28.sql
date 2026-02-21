
-- Restrict all RLS policies to authenticated role only (fix anonymous access warnings)

-- ai_question_usage
DROP POLICY IF EXISTS "Users can manage own AI usage" ON public.ai_question_usage;
CREATE POLICY "Users can manage own AI usage" ON public.ai_question_usage FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- call_usage
DROP POLICY IF EXISTS "Clinicians can view their calls" ON public.call_usage;
CREATE POLICY "Clinicians can view their calls" ON public.call_usage FOR SELECT TO authenticated USING (auth.uid() = clinician_id);
DROP POLICY IF EXISTS "Users can manage own calls" ON public.call_usage;
CREATE POLICY "Users can manage own calls" ON public.call_usage FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- chat_credit_usage
DROP POLICY IF EXISTS "Users can manage own credits" ON public.chat_credit_usage;
CREATE POLICY "Users can manage own credits" ON public.chat_credit_usage FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- chat_messages
DROP POLICY IF EXISTS "Users can view own messages" ON public.chat_messages;
CREATE POLICY "Users can view own messages" ON public.chat_messages FOR SELECT TO authenticated USING ((auth.uid() = sender_id) OR (auth.uid() = receiver_id));
DROP POLICY IF EXISTS "Users can send messages" ON public.chat_messages;
CREATE POLICY "Users can send messages" ON public.chat_messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = sender_id);

-- clinician_assignments
DROP POLICY IF EXISTS "Clinicians can view own assignments" ON public.clinician_assignments;
CREATE POLICY "Clinicians can view own assignments" ON public.clinician_assignments FOR SELECT TO authenticated USING (has_role(auth.uid(), 'clinician'::app_role) AND (clinician_id = auth.uid()));
DROP POLICY IF EXISTS "Hospital admins can manage assignments" ON public.clinician_assignments;
CREATE POLICY "Hospital admins can manage assignments" ON public.clinician_assignments FOR ALL TO authenticated USING (has_role(auth.uid(), 'hospital_primary_admin'::app_role) OR has_role(auth.uid(), 'hospital_secondary_admin'::app_role));
DROP POLICY IF EXISTS "Operators can manage assignments" ON public.clinician_assignments;
CREATE POLICY "Operators can manage assignments" ON public.clinician_assignments FOR ALL TO authenticated USING (has_role(auth.uid(), 'operator'::app_role));
DROP POLICY IF EXISTS "Patients can view own assignments" ON public.clinician_assignments;
CREATE POLICY "Patients can view own assignments" ON public.clinician_assignments FOR SELECT TO authenticated USING (patient_id IN (SELECT get_patient_id_for_user(auth.uid())));

-- clinician_profiles
DROP POLICY IF EXISTS "Clinicians can insert own profile" ON public.clinician_profiles;
CREATE POLICY "Clinicians can insert own profile" ON public.clinician_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Clinicians can update own profile" ON public.clinician_profiles;
CREATE POLICY "Clinicians can update own profile" ON public.clinician_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Clinicians can view own profile" ON public.clinician_profiles;
CREATE POLICY "Clinicians can view own profile" ON public.clinician_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Hospital admins can view clinician profiles" ON public.clinician_profiles;
CREATE POLICY "Hospital admins can view clinician profiles" ON public.clinician_profiles FOR SELECT TO authenticated USING (has_role(auth.uid(), 'hospital_primary_admin'::app_role) OR has_role(auth.uid(), 'hospital_secondary_admin'::app_role));
DROP POLICY IF EXISTS "Operators can manage clinician profiles" ON public.clinician_profiles;
CREATE POLICY "Operators can manage clinician profiles" ON public.clinician_profiles FOR ALL TO authenticated USING (has_role(auth.uid(), 'operator'::app_role));

-- community_messages
DROP POLICY IF EXISTS "Authenticated can view messages" ON public.community_messages;
CREATE POLICY "Authenticated can view messages" ON public.community_messages FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Users can insert own messages" ON public.community_messages;
CREATE POLICY "Users can insert own messages" ON public.community_messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- health_checkins
DROP POLICY IF EXISTS "Clinicians can view assigned patient checkins" ON public.health_checkins;
CREATE POLICY "Clinicians can view assigned patient checkins" ON public.health_checkins FOR SELECT TO authenticated USING (has_role(auth.uid(), 'clinician'::app_role) AND patient_id IN (SELECT get_patient_ids_for_clinician(auth.uid())));
DROP POLICY IF EXISTS "Patients can manage own checkins" ON public.health_checkins;
CREATE POLICY "Patients can manage own checkins" ON public.health_checkins FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- hospital_admins
DROP POLICY IF EXISTS "Admins can view own hospital admin record" ON public.hospital_admins;
CREATE POLICY "Admins can view own hospital admin record" ON public.hospital_admins FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Operators can view hospital_admins" ON public.hospital_admins;
CREATE POLICY "Operators can view hospital_admins" ON public.hospital_admins FOR ALL TO authenticated USING (has_role(auth.uid(), 'operator'::app_role));
DROP POLICY IF EXISTS "Primary admins can manage hospital admins" ON public.hospital_admins;
CREATE POLICY "Primary admins can manage hospital admins" ON public.hospital_admins FOR ALL TO authenticated USING (has_role(auth.uid(), 'hospital_primary_admin'::app_role));
DROP POLICY IF EXISTS "Secondary admins can view their records" ON public.hospital_admins;
CREATE POLICY "Secondary admins can view their records" ON public.hospital_admins FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own hospital admin record" ON public.hospital_admins;
CREATE POLICY "Users can insert own hospital admin record" ON public.hospital_admins FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- hospitals
DROP POLICY IF EXISTS "Authenticated users can view hospitals" ON public.hospitals;
CREATE POLICY "Authenticated users can view hospitals" ON public.hospitals FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Operators can view all hospitals" ON public.hospitals;
CREATE POLICY "Operators can view all hospitals" ON public.hospitals FOR ALL TO authenticated USING (has_role(auth.uid(), 'operator'::app_role));
DROP POLICY IF EXISTS "Primary admins can manage hospitals" ON public.hospitals;
CREATE POLICY "Primary admins can manage hospitals" ON public.hospitals FOR ALL TO authenticated USING (has_role(auth.uid(), 'hospital_primary_admin'::app_role));
DROP POLICY IF EXISTS "Users can submit hospitals" ON public.hospitals;
CREATE POLICY "Users can submit hospitals" ON public.hospitals FOR INSERT TO authenticated WITH CHECK (auth.uid() = submitted_by);

-- medications
DROP POLICY IF EXISTS "Patients can manage own medications" ON public.medications;
CREATE POLICY "Patients can manage own medications" ON public.medications FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- patient_codes
DROP POLICY IF EXISTS "Doctors can create codes" ON public.patient_codes;
CREATE POLICY "Doctors can create codes" ON public.patient_codes FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'hospital_secondary_admin'::app_role) AND auth.uid() = created_by);
DROP POLICY IF EXISTS "Doctors can view own codes" ON public.patient_codes;
CREATE POLICY "Doctors can view own codes" ON public.patient_codes FOR SELECT TO authenticated USING (auth.uid() = created_by);
DROP POLICY IF EXISTS "Anyone authenticated can validate codes" ON public.patient_codes;
CREATE POLICY "Anyone authenticated can validate codes" ON public.patient_codes FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Users can claim codes" ON public.patient_codes;
CREATE POLICY "Users can claim codes" ON public.patient_codes FOR UPDATE TO authenticated USING (used_by IS NULL OR used_by = auth.uid());
DROP POLICY IF EXISTS "Operators can manage codes" ON public.patient_codes;
CREATE POLICY "Operators can manage codes" ON public.patient_codes FOR ALL TO authenticated USING (has_role(auth.uid(), 'operator'::app_role));
DROP POLICY IF EXISTS "Primary admins can view hospital codes" ON public.patient_codes;
CREATE POLICY "Primary admins can view hospital codes" ON public.patient_codes FOR SELECT TO authenticated USING (has_role(auth.uid(), 'hospital_primary_admin'::app_role));

-- patients
DROP POLICY IF EXISTS "Clinicians can view assigned patients" ON public.patients;
CREATE POLICY "Clinicians can view assigned patients" ON public.patients FOR SELECT TO authenticated USING (has_role(auth.uid(), 'clinician'::app_role) AND id IN (SELECT get_patient_ids_for_clinician(auth.uid())));
DROP POLICY IF EXISTS "Hospital admins can view their patients" ON public.patients;
CREATE POLICY "Hospital admins can view their patients" ON public.patients FOR SELECT TO authenticated USING (has_role(auth.uid(), 'hospital_primary_admin'::app_role) OR has_role(auth.uid(), 'hospital_secondary_admin'::app_role));
DROP POLICY IF EXISTS "Operators can view all patients" ON public.patients;
CREATE POLICY "Operators can view all patients" ON public.patients FOR SELECT TO authenticated USING (has_role(auth.uid(), 'operator'::app_role));
DROP POLICY IF EXISTS "Patients can insert own record" ON public.patients;
CREATE POLICY "Patients can insert own record" ON public.patients FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Patients can update own record" ON public.patients;
CREATE POLICY "Patients can update own record" ON public.patients FOR UPDATE TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Patients can view own record" ON public.patients;
CREATE POLICY "Patients can view own record" ON public.patients FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Secondary admins can enroll patients" ON public.patients;
CREATE POLICY "Secondary admins can enroll patients" ON public.patients FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'hospital_secondary_admin'::app_role));

-- profiles
DROP POLICY IF EXISTS "Clinicians can view assigned patient profiles" ON public.profiles;
CREATE POLICY "Clinicians can view assigned patient profiles" ON public.profiles FOR SELECT TO authenticated USING (has_role(auth.uid(), 'clinician'::app_role) AND user_id IN (SELECT get_clinician_patient_user_ids(auth.uid())));
DROP POLICY IF EXISTS "Hospital admins can view patient profiles" ON public.profiles;
CREATE POLICY "Hospital admins can view patient profiles" ON public.profiles FOR SELECT TO authenticated USING ((has_role(auth.uid(), 'hospital_primary_admin'::app_role) OR has_role(auth.uid(), 'hospital_secondary_admin'::app_role)) AND user_id IN (SELECT get_patient_user_ids_for_hospital_admin(auth.uid())));
DROP POLICY IF EXISTS "Operators can view all profiles" ON public.profiles;
CREATE POLICY "Operators can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (has_role(auth.uid(), 'operator'::app_role));
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- user_roles
DROP POLICY IF EXISTS "Operators can manage user_roles" ON public.user_roles;
CREATE POLICY "Operators can manage user_roles" ON public.user_roles FOR ALL TO authenticated USING (has_role(auth.uid(), 'operator'::app_role));
DROP POLICY IF EXISTS "Users can insert own role" ON public.user_roles;
CREATE POLICY "Users can insert own role" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- vitals
DROP POLICY IF EXISTS "Clinicians can view assigned patient vitals" ON public.vitals;
CREATE POLICY "Clinicians can view assigned patient vitals" ON public.vitals FOR SELECT TO authenticated USING (has_role(auth.uid(), 'clinician'::app_role) AND patient_id IN (SELECT get_patient_ids_for_clinician(auth.uid())));
DROP POLICY IF EXISTS "Patients can manage own vitals" ON public.vitals;
CREATE POLICY "Patients can manage own vitals" ON public.vitals FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
