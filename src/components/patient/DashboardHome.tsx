import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import {
  Heart, Activity, Phone, Sparkles, ChevronRight,
  AlertTriangle, Clock, Baby, BookOpen,
  Thermometer, Droplets, Settings,
  Calendar, Trophy, Flame, ClipboardCheck, MessageCircle, Pill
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

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" as const } },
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
  const [nextAppointment, setNextAppointment] = useState<any>(null);
  const [totalPoints, setTotalPoints] = useState(0);
  const [checkinStreak, setCheckinStreak] = useState(0);

  const userName = user?.user_metadata?.full_name?.split(" ")[0] || "Mama";
  const monthYear = new Date().toISOString().slice(0, 7);
  const trimester = !weeksPregnant ? null : weeksPregnant <= 13 ? 1 : weeksPregnant <= 27 ? 2 : 3;
  const trimesterLabel = trimester === 1 ? "1st Trimester" : trimester === 2 ? "2nd Trimester" : trimester === 3 ? "3rd Trimester" : null;
  const weeksRemaining = weeksPregnant ? 40 - weeksPregnant : null;
  const progressPct = weeksPregnant ? Math.min(weeksPregnant / 40 * 100, 100) : 0;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const todayStr = new Date().toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" });
  const estimatedDueDate = patient?.due_date
    ? new Date(patient.due_date).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" })
    : null;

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
        setEducationArticles(relevant.length > 0 ? relevant.slice(0, 3) : data.slice(0, 3));
      } else {
        setEducationArticles(data.slice(0, 3));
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
      setDailyInsight("Stay hydrated and take your prenatal vitamins today. 💧");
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
      .from("appointments").select("*").eq("user_id", user.id)
      .gte("appointment_date", new Date().toISOString())
      .order("appointment_date", { ascending: true }).limit(1).maybeSingle();
    if (data) setNextAppointment(data);
  };

  const fetchGamification = async () => {
    if (!user) return;
    const { data: points } = await supabase.from("points_ledger").select("points").eq("user_id", user.id);
    setTotalPoints((points || []).reduce((s, r) => s + r.points, 0));
    const { data: streak } = await supabase
      .from("streaks").select("current_streak").eq("user_id", user.id)
      .eq("streak_type", "checkin").maybeSingle();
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
      {/* ── Top Bar ── */}
      <div className="sticky top-0 z-40 gradient-warm border-b border-border/60 backdrop-blur-xl" style={{ minHeight: "clamp(72px, 12vh, 110px)" }}>
        <div className="patient-container-inner px-4 py-4 flex items-center justify-between">
          <div className="min-w-0 flex-1">
            <h1 className="font-display font-bold text-foreground leading-tight truncate" style={{ fontSize: "clamp(1.25rem, 4.5vw, 1.6rem)" }}>
              {greeting}, {userName}
            </h1>
            <p className="text-muted-foreground leading-tight mt-0.5" style={{ fontSize: "clamp(0.75rem, 2.8vw, 0.875rem)" }}>
              {trimesterLabel && weeksPregnant
                ? `${trimesterLabel} · ${weeksPregnant} weeks pregnant`
                : "Welcome to Maternal"}
            </p>
            <p className="text-muted-foreground/60 leading-tight mt-0.5" style={{ fontSize: "clamp(0.65rem, 2.2vw, 0.75rem)" }}>
              {todayStr}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-10 h-10 rounded-2xl gradient-primary flex items-center justify-center shadow-maternal">
              <Heart className="h-5 w-5 text-primary-foreground" />
            </div>
            <button onClick={() => onNavigate("profile")} className="w-9 h-9 rounded-xl bg-foreground/5 flex items-center justify-center hover:bg-foreground/10 transition-colors" aria-label="Settings">
              <Settings className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </div>

      <motion.div
        variants={stagger}
        initial="hidden"
        animate="show"
        className="patient-content space-y-4"
      >
        {/* ── Pregnancy Progress Card ── */}
        <motion.div variants={fadeUp} className="bg-card rounded-2xl border border-border p-5 shadow-sm">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Pregnancy Progress</p>
          <div className="flex items-end justify-between mb-1">
            <p className="text-4xl font-display font-bold text-foreground leading-none">
              {weeksPregnant ?? "—"} <span className="text-lg font-semibold text-muted-foreground">Weeks</span>
            </p>
            {weeksRemaining != null && (
              <p className="text-sm text-muted-foreground">{weeksRemaining} weeks to go</p>
            )}
          </div>
          <div className="mt-3 bg-muted rounded-full h-3 overflow-hidden">
            <motion.div
              className="h-full rounded-full gradient-primary"
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </div>
          {estimatedDueDate && (
            <p className="text-xs text-muted-foreground mt-3">
              Estimated Due Date: <span className="font-medium text-foreground">{estimatedDueDate}</span>
            </p>
          )}
          {weeksPregnant && babySizes[weeksPregnant] && (
            <p className="text-[11px] text-muted-foreground/70 mt-1.5 leading-relaxed">
              🍼 Your baby is about the size of a <span className="font-medium text-foreground">{babySizes[weeksPregnant]}</span> and developing stronger movements.
            </p>
          )}
        </motion.div>

        {/* ── AI Daily Insight ── */}
        <motion.div variants={fadeUp} className="glass-card rounded-2xl px-4 py-3.5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-accent/12 flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4 text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-bold text-accent uppercase tracking-widest">Today's Tip</span>
              {loadingInsight ? (
                <div className="h-4 bg-accent/10 rounded mt-1.5 animate-pulse-soft w-3/4" />
              ) : (
                <p className="text-sm text-foreground mt-1 leading-relaxed">{trimmedInsight}</p>
              )}
            </div>
          </div>
        </motion.div>

        {/* ── Quick Actions (5 actions matching nav + extras) ── */}
        <motion.div variants={fadeUp}>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">Quick Actions</p>
          <div className="grid grid-cols-4 gap-3">
            <QuickAction icon={ClipboardCheck} label="Check-in" color="gradient-warm" iconColor="text-primary" onClick={() => onNavigate("checkin")} />
            <QuickAction icon={Thermometer} label="Vitals" color="bg-maternal-purple-light" iconColor="text-maternal-purple" onClick={() => onNavigate("vitals")} />
            <QuickAction icon={Sparkles} label="Ask AI" color="bg-accent/10" iconColor="text-accent" onClick={() => onNavigate("ai")} />
            <QuickAction icon={Phone} label="Call Doc" color="bg-destructive/8" iconColor="text-destructive" onClick={() => setShowCallModal(true)} />
          </div>
        </motion.div>

        {/* ── Stats Row: Streak + Next Appointment ── */}
        <motion.div variants={fadeUp} className="grid grid-cols-2 gap-3">
          <button onClick={() => onNavigate("rewards")} className="bg-card rounded-2xl border border-border p-4 text-left hover:shadow-sm transition-shadow active:scale-[0.98]">
            <div className="flex items-center gap-2 mb-2">
              <Flame className="h-4 w-4 text-destructive" />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Streak</span>
            </div>
            <p className="text-2xl font-display font-bold text-foreground">{checkinStreak}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{totalPoints} points earned</p>
          </button>

          <button onClick={() => onNavigate("appointments")} className="bg-card rounded-2xl border border-border p-4 text-left hover:shadow-sm transition-shadow active:scale-[0.98]">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="h-4 w-4 text-primary" />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Next Visit</span>
            </div>
            {nextAppointment ? (
              <>
                <p className="text-sm font-semibold text-foreground truncate">{nextAppointment.title}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {new Date(nextAppointment.appointment_date).toLocaleDateString([], { month: "short", day: "numeric" })}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-muted-foreground">None set</p>
                <p className="text-[10px] text-primary mt-0.5">Tap to schedule →</p>
              </>
            )}
          </button>
        </motion.div>

        {/* ── Recent Check-in & Vitals ── */}
        {(latestCheckin || latestVitals) && (
          <motion.div variants={fadeUp}>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">Recent Readings</p>
            <div className="grid grid-cols-2 gap-3">
              {latestCheckin && (
                <>
                  <StatCard icon={Heart} label="Wellbeing" value={`${latestCheckin.wellbeing_score}/5`} iconColor="text-primary" time={lastCheckinTime} />
                  <StatCard icon={Baby} label="Movement" value={latestCheckin.fetal_movement || "N/A"} iconColor="text-accent" />
                </>
              )}
              {latestVitals?.bp_systolic && (
                <StatCard icon={Droplets} label="Blood Pressure" value={`${latestVitals.bp_systolic}/${latestVitals.bp_diastolic}`} iconColor="text-maternal-purple" />
              )}
              {latestVitals?.temperature && (
                <StatCard icon={Thermometer} label="Temperature" value={`${latestVitals.temperature}°C`} iconColor="text-maternal-amber" />
              )}
            </div>
          </motion.div>
        )}

        {/* ── Daily Check-in CTA ── */}
        <motion.div variants={fadeUp}>
          <button
            onClick={() => onNavigate("checkin")}
            className="w-full bg-card rounded-2xl border border-border p-4 flex items-center gap-3.5 hover:shadow-sm transition-shadow active:scale-[0.99]"
          >
            <div className="w-11 h-11 rounded-xl gradient-warm flex items-center justify-center shrink-0">
              <Activity className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 text-left min-w-0">
              <p className="text-sm font-semibold text-foreground">Daily Check-in</p>
              <p className="text-[11px] text-muted-foreground">
                {lastCheckinTime ? `Last: ${lastCheckinTime} · Score: ${latestCheckin?.wellbeing_score}/5` : "How are you feeling today?"}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
          </button>
        </motion.div>

        {/* ── Education Peek ── */}
        {educationArticles.length > 0 && (
          <motion.div variants={fadeUp}>
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Learn</p>
              <button onClick={() => onNavigate("learn")} className="text-[11px] text-primary font-medium hover:underline">
                See all →
              </button>
            </div>
            <div className="space-y-2">
              {educationArticles.map((article: any) => (
                <div key={article.id} className="bg-card rounded-xl border border-border p-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-maternal-purple-light flex items-center justify-center shrink-0">
                    <BookOpen className="h-4 w-4 text-maternal-purple" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-foreground truncate">{article.title}</p>
                    <p className="text-[11px] text-muted-foreground">{article.summary || `Week ${article.pregnancy_week}`}</p>
                  </div>
                  {article.external_link && (
                    <a href={article.external_link} target="_blank" rel="noopener noreferrer" className="text-[11px] text-primary hover:underline shrink-0">
                      Read →
                    </a>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Danger Signs ── */}
        <motion.div variants={fadeUp}>
          <button
            onClick={() => setShowDangerSigns(!showDangerSigns)}
            className="w-full bg-destructive/6 rounded-2xl border border-destructive/12 p-3.5 flex items-center gap-3 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-destructive/10 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-4 w-4 text-destructive" />
            </div>
            <div className="flex-1">
              <p className="text-[13px] font-semibold text-foreground">Danger Signs</p>
              <p className="text-[11px] text-muted-foreground">Know when to seek help</p>
            </div>
            <ChevronRight className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${showDangerSigns ? "rotate-90" : ""}`} />
          </button>
          {showDangerSigns && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-2 bg-card rounded-2xl border border-border p-4 space-y-2">
              <p className="text-[11px] text-destructive font-semibold uppercase tracking-wide mb-2">
                Go to the hospital immediately if you experience:
              </p>
              {DANGER_SIGNS.map((sign, i) => (
                <div key={i} className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-destructive mt-1.5 shrink-0" />
                  <span className="text-sm text-foreground">{sign}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-border mt-3">
                <p className="text-[11px] text-muted-foreground">If in doubt, always contact your healthcare provider.</p>
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* ── Call Doctor ── */}
        <motion.div variants={fadeUp}>
          <Button
            className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-2xl py-5 text-sm font-semibold shadow-sm"
            onClick={() => setShowCallModal(true)}
          >
            <Phone className="mr-2 h-4 w-4" /> Call Doctor/Midwife
          </Button>
          <p className="text-[11px] text-muted-foreground text-center mt-1.5">
            <Clock className="inline h-3 w-3 mr-0.5 -mt-0.5" />
            {callsUsed >= 1 ? "Monthly call used" : "1 free call this month"}
          </p>
        </motion.div>
      </motion.div>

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

/* ── Quick Action Button ── */
function QuickAction({ icon: Icon, label, color, iconColor, onClick }: {
  icon: any; label: string; color: string; iconColor: string; onClick: () => void;
}) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1.5 active:scale-95 transition-transform">
      <div className={`w-14 h-14 rounded-2xl ${color} flex items-center justify-center shadow-sm`}>
        <Icon className={`h-6 w-6 ${iconColor}`} />
      </div>
      <span className="text-[10px] font-medium text-foreground">{label}</span>
    </button>
  );
}

/* ── Stat Card ── */
function StatCard({ icon: Icon, label, value, iconColor, time }: {
  icon: any; label: string; value: string; iconColor: string; time?: string | null;
}) {
  return (
    <div className="bg-card rounded-xl p-3.5 border border-border">
      <div className="flex items-center gap-2 mb-1.5">
        <Icon className={`h-3.5 w-3.5 ${iconColor}`} />
        <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-lg font-display font-bold text-foreground capitalize">{value}</p>
      {time && <p className="text-[10px] text-muted-foreground mt-0.5">{time}</p>}
    </div>
  );
}
