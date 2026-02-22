import { useAuth } from "@/contexts/AuthContext";
import { PatientData } from "@/pages/PatientDashboard";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { User, LogOut, Heart, Droplets, Moon, Sun, Shield, Info, FileText, ChevronRight, Bell } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { NotificationSettings } from "@/components/NotificationSettings";
import { useState } from "react";

interface ProfilePageProps {
  patient: PatientData | null;
}

export function ProfilePage({ patient }: ProfilePageProps) {
  const { user, signOut } = useAuth();
  const { isDark, toggle } = useTheme("patient");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  return (
    <div className="patient-content patient-safe-bottom pt-6">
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
      <div className="bg-card rounded-xl p-4 border border-border flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          {isDark ? <Moon className="h-5 w-5 text-primary" /> : <Sun className="h-5 w-5 text-primary" />}
          <div>
            <p className="text-sm font-medium text-foreground">Dark Mode</p>
            <p className="text-[10px] text-muted-foreground">Easier on the eyes at night</p>
          </div>
        </div>
        <Switch checked={isDark} onCheckedChange={toggle} />
      </div>

      {/* Menu Items */}
      <div className="space-y-1 mb-4">
        <MenuButton icon={Bell} label="Notifications" onClick={() => setShowNotifications(!showNotifications)} open={showNotifications} />
        {showNotifications && (
          <div className="bg-card rounded-xl border border-border p-3 ml-2">
            <NotificationSettings role="patient" />
          </div>
        )}

        <MenuButton icon={Info} label="About SafeMaternal" onClick={() => setShowAbout(!showAbout)} open={showAbout} />
        {showAbout && (
          <div className="bg-card rounded-xl border border-border p-4 ml-2 space-y-2">
            <p className="text-sm font-semibold text-foreground">SafeMaternal</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              SafeMaternal is a maternal healthcare platform designed to support expecting mothers throughout their pregnancy journey. 
              We connect patients with certified clinicians and midwives, provide AI-powered health insights, and foster a supportive community of mothers.
            </p>
            <p className="text-xs text-muted-foreground">Version 1.0.0</p>
          </div>
        )}

        <MenuButton icon={Shield} label="Privacy Policy" onClick={() => setShowPrivacy(!showPrivacy)} open={showPrivacy} />
        {showPrivacy && (
          <div className="bg-card rounded-xl border border-border p-4 ml-2 space-y-2">
            <p className="text-sm font-semibold text-foreground">Privacy & Data Protection</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Your health data is encrypted and stored securely in compliance with HIPAA regulations. We never share your personal information 
              with third parties without your explicit consent. Your community posts are anonymous — your real name is never exposed.
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              You can request deletion of your data at any time by contacting our support team. All communications between you and your 
              healthcare provider are encrypted end-to-end.
            </p>
          </div>
        )}

        <MenuButton icon={FileText} label="Terms of Service" onClick={() => {}} />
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

function MenuButton({ icon: Icon, label, onClick, open }: { icon: any; label: string; onClick: () => void; open?: boolean }) {
  return (
    <button
      onClick={onClick}
      className="w-full bg-card rounded-xl p-4 border border-border flex items-center gap-3 hover:bg-muted/50 transition-colors"
    >
      <Icon className="h-5 w-5 text-primary shrink-0" />
      <span className="text-sm font-medium text-foreground flex-1 text-left">{label}</span>
      <ChevronRight className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`} />
    </button>
  );
}
