import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface NotificationPrefs {
  medication_reminder: boolean;
  checkin_reminder: boolean;
  community_message: boolean;
  doctor_message: boolean;
  appointment_alert: boolean;
  patient_assigned: boolean;
  patient_alert: boolean;
  patient_message: boolean;
  clinician_approval: boolean;
  patient_enrolled: boolean;
  hospital_approval: boolean;
  clinician_pending: boolean;
}

const DEFAULT_PREFS: NotificationPrefs = {
  medication_reminder: true,
  checkin_reminder: true,
  community_message: true,
  doctor_message: true,
  appointment_alert: true,
  patient_assigned: true,
  patient_alert: true,
  patient_message: true,
  clinician_approval: true,
  patient_enrolled: true,
  hospital_approval: true,
  clinician_pending: true,
};

export function useNotificationPreferences() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchPrefs();
  }, [user]);

  const fetchPrefs = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (data) {
      const { id, user_id, created_at, updated_at, ...rest } = data;
      setPrefs(rest as NotificationPrefs);
    }
    setLoading(false);
  };

  const updatePref = async (key: keyof NotificationPrefs, value: boolean) => {
    if (!user) return;
    const newPrefs = { ...prefs, [key]: value };
    setPrefs(newPrefs);

    await supabase
      .from('notification_preferences')
      .upsert({
        user_id: user.id,
        ...newPrefs,
      }, { onConflict: 'user_id' });
  };

  return { prefs, loading, updatePref };
}
