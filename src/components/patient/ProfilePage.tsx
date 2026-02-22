import { useAuth } from "@/contexts/AuthContext";
import { PatientData } from "@/pages/PatientDashboard";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { User, LogOut, Heart, Droplets, Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { NotificationSettings } from "@/components/NotificationSettings";

interface ProfilePageProps {
  patient: PatientData | null;
}

export function ProfilePage({ patient }: ProfilePageProps) {
  const { user, signOut } = useAuth();
  const { isDark, toggle } = useTheme("patient");

  return (
    <div className="max-w-md mx-auto px-4 pt-6 pb-24">
      <h2 className="text-lg font-display font-bold text-foreground mb-5">My Profile</h2>

      {/* Avatar & Name */}
      <div className="bg-card rounded-2xl p-6 border border-border mb-4 text-center">
        <div className="w-16 h-16 rounded-full gradient-maternal flex items-center justify-center mx-auto mb-3 shadow-maternal">
          <User className="w-7 h-7 text-primary-foreground" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">
          {user?.user_metadata?.full_name || "Mama"}
        </h3>
        <p className="text-xs text-muted-foreground">{user?.email}</p>
      </div>

      {/* Info cards */}
      <div className="space-y-2 mb-4">
        <div className="bg-card rounded-xl p-4 border border-border flex items-center gap-3">
          <Heart className="h-5 w-5 text-primary shrink-0" />
          <div className="flex-1">
            <p className="text-[10px] text-muted-foreground">Due Date</p>
            <p className="text-sm font-medium text-foreground">
              {patient?.due_date ? new Date(patient.due_date).toLocaleDateString() : "Not set"}
            </p>
          </div>
        </div>
        <div className="bg-card rounded-xl p-4 border border-border flex items-center gap-3">
          <Droplets className="h-5 w-5 text-primary shrink-0" />
          <div className="flex-1">
            <p className="text-[10px] text-muted-foreground">Blood Type</p>
            <p className="text-sm font-medium text-foreground">{patient?.blood_type || "Not set"}</p>
          </div>
        </div>
      </div>

      {/* Theme Toggle */}
      <div className="bg-card rounded-xl p-4 border border-border flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          {isDark ? <Moon className="h-5 w-5 text-primary" /> : <Sun className="h-5 w-5 text-primary" />}
          <div>
            <p className="text-sm font-medium text-foreground">Dark Mode</p>
            <p className="text-[10px] text-muted-foreground">Easier on the eyes at night</p>
          </div>
        </div>
        <Switch checked={isDark} onCheckedChange={toggle} />
      </div>

      {/* Notification Settings */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-foreground mb-3">Notifications</h3>
        <NotificationSettings role="patient" />
      </div>

      <Button
        onClick={signOut}
        variant="outline"
        className="w-full border-destructive text-destructive hover:bg-destructive/10 rounded-xl"
      >
        <LogOut className="mr-2 h-4 w-4" /> Sign Out
      </Button>
    </div>
  );
}
