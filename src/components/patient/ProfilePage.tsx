import { useAuth } from "@/contexts/AuthContext";
import { PatientData } from "@/pages/PatientDashboard";
import { Button } from "@/components/ui/button";
import { User, LogOut, Heart, Droplets, Phone } from "lucide-react";

interface ProfilePageProps {
  patient: PatientData | null;
}

export function ProfilePage({ patient }: ProfilePageProps) {
  const { user, signOut } = useAuth();

  return (
    <div className="max-w-md mx-auto px-4 pt-6">
      <h2 className="text-xl font-display font-bold text-foreground mb-6">Profile</h2>

      <div className="bg-card rounded-2xl p-6 border border-border mb-4 text-center">
        <div className="w-16 h-16 rounded-full gradient-maternal flex items-center justify-center mx-auto mb-3">
          <User className="w-8 h-8 text-primary-foreground" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">
          {user?.user_metadata?.full_name || "Mama"}
        </h3>
        <p className="text-sm text-muted-foreground">{user?.email}</p>
      </div>

      <div className="space-y-3 mb-6">
        <div className="bg-card rounded-xl p-4 border border-border flex items-center gap-3">
          <Heart className="h-5 w-5 text-primary" />
          <div>
            <p className="text-xs text-muted-foreground">Due Date</p>
            <p className="text-sm font-medium text-foreground">
              {patient?.due_date ? new Date(patient.due_date).toLocaleDateString() : "Not set"}
            </p>
          </div>
        </div>
        <div className="bg-card rounded-xl p-4 border border-border flex items-center gap-3">
          <Droplets className="h-5 w-5 text-primary" />
          <div>
            <p className="text-xs text-muted-foreground">Blood Type</p>
            <p className="text-sm font-medium text-foreground">{patient?.blood_type || "Not set"}</p>
          </div>
        </div>
      </div>

      <Button
        onClick={signOut}
        variant="outline"
        className="w-full border-destructive text-destructive hover:bg-destructive/10"
      >
        <LogOut className="mr-2 h-4 w-4" /> Sign Out
      </Button>
    </div>
  );
}
