import { Bell, BellOff, BellRing } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useNotificationPreferences, NotificationPrefs } from "@/hooks/useNotificationPreferences";
import { toast } from "@/hooks/use-toast";

interface NotificationSettingsProps {
  role: "patient" | "clinician" | "hospital_admin" | "operator";
}

const PREF_LABELS: Record<string, { label: string; desc: string; roles: string[] }> = {
  medication_reminder: { label: "Medication Reminders", desc: "Get reminded to take your medications", roles: ["patient"] },
  checkin_reminder: { label: "Check-in Reminders", desc: "Daily health check-in reminders", roles: ["patient"] },
  community_message: { label: "Community Messages", desc: "New messages in community chat", roles: ["patient"] },
  doctor_message: { label: "Doctor Messages", desc: "Messages from your doctor/midwife", roles: ["patient"] },
  appointment_alert: { label: "Appointment Alerts", desc: "Upcoming appointment reminders", roles: ["patient"] },
  patient_assigned: { label: "Patient Assigned", desc: "When a new patient is assigned to you", roles: ["clinician"] },
  patient_alert: { label: "Patient Alerts", desc: "High-risk patient alerts and check-in concerns", roles: ["clinician"] },
  patient_message: { label: "Patient Messages", desc: "Messages from your patients", roles: ["clinician"] },
  clinician_approval: { label: "Clinician Approvals", desc: "When a clinician application needs review", roles: ["hospital_admin", "operator"] },
  patient_enrolled: { label: "Patient Enrolled", desc: "When a new patient is enrolled", roles: ["hospital_admin"] },
  hospital_approval: { label: "Hospital Approvals", desc: "When a hospital registration needs review", roles: ["operator"] },
  clinician_pending: { label: "Clinician Pending", desc: "When a clinician application is submitted", roles: ["operator"] },
};

export function NotificationSettings({ role }: NotificationSettingsProps) {
  const { isSupported, isSubscribed, permission, loading: pushLoading, subscribe, unsubscribe } = usePushNotifications();
  const { prefs, loading: prefsLoading, updatePref } = useNotificationPreferences();

  const relevantPrefs = Object.entries(PREF_LABELS).filter(([, config]) => config.roles.includes(role));

  const handleSubscribe = async () => {
    const success = await subscribe();
    if (success) {
      toast({ title: "Push notifications enabled! 🔔" });
    } else if (permission === "denied") {
      toast({ title: "Notifications blocked", description: "Please enable notifications in your browser settings.", variant: "destructive" });
    }
  };

  if (!isSupported) {
    return (
      <div className="bg-card rounded-xl p-4 border border-border">
        <div className="flex items-center gap-3">
          <BellOff className="h-5 w-5 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium text-foreground">Push Notifications</p>
            <p className="text-xs text-muted-foreground">Not supported in this browser</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Enable/Disable Push */}
      <div className="bg-card rounded-xl p-4 border border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isSubscribed ? (
              <BellRing className="h-5 w-5 text-accent" />
            ) : (
              <Bell className="h-5 w-5 text-muted-foreground" />
            )}
            <div>
              <p className="text-sm font-medium text-foreground">Push Notifications</p>
              <p className="text-xs text-muted-foreground">
                {isSubscribed ? "Enabled — you'll receive alerts" : "Enable to receive browser alerts"}
              </p>
            </div>
          </div>
          {isSubscribed ? (
            <Button size="sm" variant="outline" onClick={unsubscribe} disabled={pushLoading}>
              Disable
            </Button>
          ) : (
            <Button size="sm" onClick={handleSubscribe} disabled={pushLoading} className="gradient-maternal text-primary-foreground">
              {pushLoading ? "..." : "Enable"}
            </Button>
          )}
        </div>
      </div>

      {/* Per-notification toggles */}
      {isSubscribed && (
        <div className="bg-card rounded-xl border border-border divide-y divide-border">
          <div className="px-4 py-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Notification Preferences</p>
          </div>
          {relevantPrefs.map(([key, config]) => (
            <div key={key} className="px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">{config.label}</p>
                <p className="text-[10px] text-muted-foreground">{config.desc}</p>
              </div>
              <Switch
                checked={prefs[key as keyof NotificationPrefs]}
                onCheckedChange={(checked) => updatePref(key as keyof NotificationPrefs, checked)}
                disabled={prefsLoading}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
