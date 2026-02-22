import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import { 
  Heart, Activity, Phone, Sparkles, ChevronRight, 
  AlertTriangle, Clock, Baby, BookOpen,
  Thermometer, Droplets, Settings, Bell, Shield,
  Calendar, Trophy, Flame, Crown, Pill, MessageCircle, Users
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { CallDoctorModal } from "./CallDoctorModal";

interface DashboardHomeProps {
  patient: PatientData | null;
  weeksPregnant: number | null;
  onNavigate: (tab: string) => void;
}

const DANGER_SIGNS = [
  "Severe headache that won't go away",
  "Blurred or changed vision",
  "Sudden swelling of face/hands",
  "Heavy vaginal bleeding",
  "Baby stops moving or moves less",
  "Severe abdominal pain",
  "High fever (>38°C / 100.4°F)",
  "Seizures or convulsions",
];

const babySizes: Record<number, string> = {
  4: "poppy seed", 5: "sesame seed", 6: "lentil", 7: "blueberry", 8: "raspberry",
  9: "cherry", 10: "strawberry", 11: "fig", 12: "lime", 13: "peach",
  14: "lemon", 15: "apple", 16: "avocado", 17: "pear", 18: "bell pepper",
  19: "mango", 20: "banana", 21: "carrot", 22: "papaya", 23: "grapefruit",
  24: "corn", 25: "cauliflower", 26: "lettuce", 27: "eggplant", 28: "coconut",
  29: "butternut squash", 30: "cabbage", 31: "coconut", 32: "jicama",
  33: "pineapple", 34: "cantaloupe", 35: "honeydew", 36: "romaine lettuce",
  37: "winter melon", 38: "pumpkin", 39: "watermelon", 40: "watermelon",
};

export function DashboardHome({ patient, weeksPregnant, onNavigate }: DashboardHomeProps) {
  const { user } = useAuth();
  const [dailyInsight, setDailyInsight] = useState<string | null>(null);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [latestCheckin, setLatestCheckin] = useState<any>(null);
  const [latestVitals, setLatestVitals] = useState<any>(null);
  const [showCallModal, setShowCallModal] = useState(false);
  const [callsUsed, setCallsUsed] = useState(0);
  const [doctorName, setDoctorName] = useState("Your Doctor/Midwife");
  const [educationArticles, setEducationArticles] = useState<any[]>([]);
  const [showDangerSigns, setShowDangerSigns] = useState(false);
  const [showEducation, setShowEducation] = useState(false);
  const [nextAppointment, setNextAppointment] = useState<any>(null);
  const [totalPoints, setTotalPoints] = useState(0);
  const [checkinStreak, setCheckinStreak] = useState(0);

  const userName = user?.user_metadata?.full_name?.split(" ")[0] || "Mama";
  const monthYear = new Date().toISOString().slice(0, 7);
  const trimester = !weeksPregnant ? null : weeksPregnant <= 13 ? 1 : weeksPregnant <= 27 ? 2 : 3;
  const daysRemaining = weeksPregnant ? (40 - weeksPregnant) * 7 : null;
  const progressPct = weeksPregnant ? Math.min((weeksPregnant / 40) * 100, 100) : 0;

  useEffect(() => {
    if (patient) {
      fetchDailyInsight();
      fetchLatestCheckin();
      fetchLatestVitals();
      fetchDoctor();
      fetchCallUsage();
      fetchEducation();
      fetchNextAppointment();
      fetchGamification();
    }
  }, [patient]);

  const fetchEducation = async () => {
    const { data } = await supabase.from("education_articles").select("*").eq("published", true).order("pregnancy_week", { ascending: true });
    if (data) {
      if (weeksPregnant) {
        const relevant = data.filter((a: any) => Math.abs(a.pregnancy_week - weeksPregnant) <= 3);
        setEducationArticles(relevant.length > 0 ? relevant : data.slice(0, 6));
      } else {
        setEducationArticles(data.slice(0, 6));
      }
    }
  };

  const fetchDailyInsight = async () => {
    setLoadingInsight(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-chat", {
        body: { type: "daily-insight", gestationalWeeks: weeksPregnant || 28 },
      });
      if (error) throw error;
      setDailyInsight(data.content);
    } catch {
      setDailyInsight("Stay hydrated and take your prenatal vitamins today.");
    } finally {
      setLoadingInsight(false);
    }
  };

  const fetchLatestCheckin = async () => {
    if (!patient) return;
    const { data } = await supabase
      .from("health_checkins").select("*").eq("patient_id", patient.id)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (data) setLatestCheckin(data);
  };

  const fetchLatestVitals = async () => {
    if (!patient) return;
    const { data } = await supabase
      .from("vitals").select("*").eq("patient_id", patient.id)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (data) setLatestVitals(data);
  };

  const fetchDoctor = async () => {
    if (!patient) return;
    const { data } = await supabase
      .from("clinician_assignments").select("clinician_id").eq("patient_id", patient.id)
      .limit(1).maybeSingle();
    if (data) {
      const { data: profile } = await supabase
        .from("profiles").select("full_name").eq("user_id", data.clinician_id).maybeSingle();
      setDoctorName(profile?.full_name || "Your Doctor/Midwife");
    }
  };

  const fetchNextAppointment = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("appointments")
      .select("*")
      .eq("user_id", user.id)
      .gte("appointment_date", new Date().toISOString())
      .order("appointment_date", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (data) setNextAppointment(data);
  };

  const fetchGamification = async () => {
    if (!user) return;
    const { data: points } = await supabase
      .from("points_ledger")
      .select("points")
      .eq("user_id", user.id);
    setTotalPoints((points || []).reduce((s, r) => s + r.points, 0));
    const { data: streak } = await supabase
      .from("streaks")
      .select("current_streak")
      .eq("user_id", user.id)
      .eq("streak_type", "checkin")
      .maybeSingle();
    setCheckinStreak(streak?.current_streak || 0);
  };

  const fetchCallUsage = async () => {
    if (!patient) return;
    const { count } = await supabase
      .from("call_usage").select("*", { count: "exact", head: true })
      .eq("patient_id", patient.id).eq("month_year", monthYear);
    setCallsUsed(count || 0);
  };

  const trimmedInsight = dailyInsight
    ? dailyInsight.split(/[.!]/).filter(Boolean).slice(0, 2).join(". ").trim() + "."
    : null;

  const lastCheckinTime = latestCheckin
    ? new Date(latestCheckin.created_at).toLocaleDateString([], { month: "short", day: "numeric" })
    : null;

  return (
    <div className="patient-container pb-24">
      {/* Premium Top Bar */}
      <div className="sticky top-0 z-40 patient-topbar">
        <div className="patient-container-inner flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/12 flex items-center justify-center">
              <Heart className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="patient-heading text-foreground">{new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening"}, {userName}!</h1>
              <p className="patient-meta text-muted-foreground">
                {trimester ? `Trimester ${trimester}` : "Welcome"} · {new Date().toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}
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
      </div>

      <div className="patient-content space-y-4">
        {/* Pregnancy Progress Card */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl border border-border p-5 shadow-sm hover-lift"
        >
          <div className="flex items-center gap-5">
            {/* Circular progress */}
            <div className="relative w-20 h-20 shrink-0">
              <svg viewBox="0 0 80 80" className="w-20 h-20 -rotate-90">
                <circle cx="40" cy="40" r="34" fill="none" stroke="hsl(var(--muted))" strokeWidth="6" />
                <circle
                  cx="40" cy="40" r="34" fill="none"
                  stroke="url(#progressGrad)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={`${progressPct * 2.136} ${213.6 - progressPct * 2.136}`}
                />
                <defs>
                  <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="hsl(var(--primary))" />
                    <stop offset="100%" stopColor="hsl(var(--accent))" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-display font-bold text-foreground leading-none">{weeksPregnant ?? "—"}</span>
                <span className="text-[9px] text-muted-foreground">weeks</span>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="patient-section-title text-foreground">
                Week {weeksPregnant ?? "—"}
                {weeksPregnant && babySizes[weeksPregnant] && (
                  <span className="text-muted-foreground font-normal"> · 🍎 {babySizes[weeksPregnant]}</span>
                )}
              </p>
              <p className="patient-caption text-muted-foreground mt-0.5">
                {daysRemaining != null ? `${daysRemaining} days until due date` : "Set your due date in profile"}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 bg-muted rounded-full h-1.5 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full gradient-maternal"
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground font-medium">{Math.round(progressPct)}%</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Daily Tip */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-maternal-green-light rounded-2xl px-4 py-3 border border-accent/15"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-accent/15 flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4 text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-semibold text-accent uppercase tracking-wide">Today's Tip</span>
              {loadingInsight ? (
                <div className="h-4 bg-accent/10 rounded mt-1.5 animate-pulse w-3/4" />
              ) : (
                <p className="patient-body text-foreground mt-1 leading-relaxed">{trimmedInsight}</p>
              )}
            </div>
          </div>
        </motion.div>

        {/* Quick Action Grid */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="patient-quick-actions"
        >
          <QuickAction icon={Activity} label="Check-in" color="bg-maternal-coral-light" iconColor="text-primary" onClick={() => onNavigate("checkin")} />
          <QuickAction icon={Pill} label="Meds" color="bg-maternal-purple-light" iconColor="text-maternal-purple" onClick={() => onNavigate("medication")} />
          <QuickAction icon={MessageCircle} label="Chat" color="bg-maternal-green-light" iconColor="text-accent" onClick={() => onNavigate("chat")} />
          <QuickAction icon={Users} label="Community" color="bg-maternal-amber-light" iconColor="text-maternal-amber" onClick={() => onNavigate("community")} />
        </motion.div>

        {/* Gamification & Next Appointment Row */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
          className="grid grid-cols-2 gap-3"
        >
          <button onClick={() => onNavigate("rewards")} className="bg-card rounded-2xl border border-border p-3.5 text-left hover-lift active:scale-[0.98]">
            <div className="flex items-center gap-2 mb-1.5">
              <Flame className="h-4 w-4 text-destructive" />
              <span className="text-[10px] font-semibold text-muted-foreground">Streak</span>
            </div>
            <p className="text-xl font-display font-bold text-foreground">{checkinStreak}</p>
            <p className="text-[9px] text-muted-foreground">days · {totalPoints} pts</p>
          </button>
          <button onClick={() => onNavigate("appointments")} className="bg-card rounded-2xl border border-border p-3.5 text-left hover-lift active:scale-[0.98]">
            <div className="flex items-center gap-2 mb-1.5">
              <Calendar className="h-4 w-4 text-primary" />
              <span className="text-[10px] font-semibold text-muted-foreground">Next Visit</span>
            </div>
            {nextAppointment ? (
              <>
                <p className="text-sm font-semibold text-foreground truncate">{nextAppointment.title}</p>
                <p className="text-[9px] text-muted-foreground">
                  {new Date(nextAppointment.appointment_date).toLocaleDateString([], { month: "short", day: "numeric" })}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-muted-foreground">None set</p>
                <p className="text-[9px] text-primary">Tap to add →</p>
              </>
            )}
          </button>
        </motion.div>

        {/* Recent Stats */}
        {(latestCheckin || latestVitals) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
          >
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Recent</p>
            <div className="patient-stats-grid">
              {latestCheckin && (
                <>
                  <StatMini icon={Heart} label="Wellbeing" value={`${latestCheckin.wellbeing_score}/5`} iconColor="text-primary" />
                  <StatMini icon={Baby} label="Movement" value={latestCheckin.fetal_movement || "N/A"} iconColor="text-accent" />
                </>
              )}
              {latestVitals?.bp_systolic && (
                <StatMini icon={Droplets} label="BP" value={`${latestVitals.bp_systolic}/${latestVitals.bp_diastolic}`} iconColor="text-maternal-purple" />
              )}
              {latestVitals?.temperature && (
                <StatMini icon={Thermometer} label="Temp" value={`${latestVitals.temperature}°C`} iconColor="text-maternal-amber" />
              )}
            </div>
          </motion.div>
        )}

        {/* Check-in CTA */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <button
            onClick={() => onNavigate("checkin")}
            className="w-full bg-card rounded-2xl border border-border p-4 flex items-center gap-3 hover:shadow-maternal transition-shadow active:scale-[0.99]"
          >
            <div className="w-10 h-10 rounded-xl bg-maternal-coral-light flex items-center justify-center shrink-0">
              <Activity className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 text-left">
              <p className="patient-section-title text-foreground">Daily Check-in</p>
              <p className="patient-caption text-muted-foreground">
                {lastCheckinTime ? `Last: ${lastCheckinTime} · Score: ${latestCheckin?.wellbeing_score}/5` : "How are you feeling today?"}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
          </button>
        </motion.div>

        {/* Education Section */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}>
          <button
            onClick={() => setShowEducation(!showEducation)}
            className="w-full bg-maternal-purple-light rounded-2xl border border-maternal-purple/15 p-3.5 flex items-center gap-3 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-maternal-purple/15 flex items-center justify-center shrink-0">
              <BookOpen className="h-4 w-4 text-maternal-purple" />
            </div>
            <div className="flex-1">
              <p className="patient-caption font-semibold text-foreground">Pregnancy Education</p>
              <p className="patient-caption text-muted-foreground">Guides & tips for every stage</p>
            </div>
            <ChevronRight className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${showEducation ? "rotate-90" : ""}`} />
          </button>
          {showEducation && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-2 space-y-2">
              {educationArticles.length === 0 ? (
                <p className="patient-caption text-muted-foreground p-3">No education articles available yet.</p>
              ) : (
                educationArticles.map((article: any) => (
                  <div key={article.id} className="bg-card rounded-lg border border-border p-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                      <BookOpen className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="patient-caption font-semibold text-foreground">{article.title}</p>
                      <p className="patient-caption text-muted-foreground">{article.summary || `Week ${article.pregnancy_week}`}</p>
                    </div>
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium">{article.category}</span>
                    {article.external_link && (
                      <a href={article.external_link} target="_blank" rel="noopener noreferrer" className="patient-caption text-primary hover:underline shrink-0">Read →</a>
                    )}
                  </div>
                ))
              )}
            </motion.div>
          )}
        </motion.div>

        {/* Danger Signs */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <button
            onClick={() => setShowDangerSigns(!showDangerSigns)}
            className="w-full bg-destructive/8 rounded-2xl border border-destructive/15 p-3.5 flex items-center gap-3 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-destructive/12 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-4 w-4 text-destructive" />
            </div>
            <div className="flex-1">
              <p className="patient-caption font-semibold text-foreground">Pregnancy Danger Signs</p>
              <p className="patient-caption text-muted-foreground">Know when to seek help immediately</p>
            </div>
            <ChevronRight className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${showDangerSigns ? "rotate-90" : ""}`} />
          </button>
          {showDangerSigns && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-2 bg-card rounded-2xl border border-border p-4 space-y-2">
              <p className="patient-caption text-destructive font-semibold uppercase tracking-wide mb-2">
                Go to the hospital immediately if you experience:
              </p>
              {DANGER_SIGNS.map((sign, i) => (
                <div key={i} className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-destructive mt-1.5 shrink-0" />
                  <span className="patient-body text-foreground">{sign}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-border mt-3">
                <p className="patient-caption text-muted-foreground">
                  If in doubt, always contact your healthcare provider.
                </p>
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Call Doctor */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Button
            className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-2xl py-5 text-sm font-semibold shadow-sm"
            onClick={() => setShowCallModal(true)}
          >
            <Phone className="mr-2 h-4 w-4" /> Call Doctor/Midwife
          </Button>
          <p className="patient-caption text-muted-foreground text-center mt-1.5">
            <Clock className="inline h-3 w-3 mr-0.5 -mt-0.5" />
            {callsUsed >= 1 ? "Monthly call used" : "1 free call this month"}
          </p>
        </motion.div>
      </div>

      <CallDoctorModal
        open={showCallModal}
        onClose={() => setShowCallModal(false)}
        doctorName={doctorName}
        callsUsed={callsUsed}
        maxCalls={1}
      />
    </div>
  );
}

/* Quick action button */
function QuickAction({ icon: Icon, label, color, iconColor, onClick }: { icon: any; label: string; color: string; iconColor: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1.5 active:scale-95 transition-transform">
      <div className={`w-14 h-14 rounded-2xl ${color} flex items-center justify-center shadow-sm`}>
        <Icon className={`h-6 w-6 ${iconColor}`} />
      </div>
      <span className="text-[10px] font-medium text-foreground">{label}</span>
    </button>
  );
}

/* Small stat card */
function StatMini({ icon: Icon, label, value, iconColor }: { icon: any; label: string; value: string; iconColor: string }) {
  return (
    <div className="bg-card rounded-xl p-3 border border-border hover-lift">
      <div className="flex items-center gap-2 mb-1">
        <Icon className={`h-3.5 w-3.5 ${iconColor}`} />
        <span className="patient-caption text-muted-foreground font-medium">{label}</span>
      </div>
      <p className="patient-section-title text-foreground capitalize">{value}</p>
    </div>
  );
}
