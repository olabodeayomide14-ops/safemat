import { Heart, Settings } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { PatientData } from "@/pages/PatientDashboard";

interface PatientTopBarProps {
  patient: PatientData | null;
  weeksPregnant: number | null;
  onNavigate: (tab: string) => void;
}

export function PatientTopBar({ patient, weeksPregnant, onNavigate }: PatientTopBarProps) {
  const { user } = useAuth();
  const userName = user?.user_metadata?.full_name?.split(" ")[0] || "Mama";
  const trimester = !weeksPregnant ? null : weeksPregnant <= 13 ? 1 : weeksPregnant <= 27 ? 2 : 3;
  const trimesterLabel = trimester === 1 ? "1st Trimester" : trimester === 2 ? "2nd Trimester" : trimester === 3 ? "3rd Trimester" : null;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const todayStr = new Date().toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border">
      <div className="patient-container-inner px-4 py-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/12 flex items-center justify-center">
              <Heart className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-[15px] font-display font-bold text-foreground leading-tight">
                {greeting}, {userName} 👋
              </h1>
              <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                {trimesterLabel && weeksPregnant
                  ? `${trimesterLabel} · ${weeksPregnant} weeks pregnant`
                  : "Welcome to SafeMaternal"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {patient?.risk_level && (
              <span className={`text-[9px] px-2 py-0.5 rounded-full font-semibold ${
                patient.risk_level === "high" ? "bg-destructive/12 text-destructive" :
                patient.risk_level === "medium" ? "bg-maternal-amber-light text-maternal-amber" :
                "bg-maternal-green-light text-accent"
              }`}>
                {patient.risk_level === "high" ? "High" : patient.risk_level === "medium" ? "Med" : "Low"}
              </span>
            )}
            <button onClick={() => onNavigate("profile")} className="w-9 h-9 rounded-xl bg-foreground/5 flex items-center justify-center hover:bg-foreground/10 transition-colors" aria-label="Settings">
              <Settings className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
        </div>
        <p className="text-[10px] text-muted-foreground/70 mt-1 ml-[52px]">Today: {todayStr}</p>
      </div>
    </div>
  );
}
