import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import { 
  Heart, Activity, Phone, Sparkles, ChevronRight, 
  AlertTriangle, Clock, Baby, Sun, Moon, BookOpen,
  Thermometer, Droplets
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { CallDoctorModal } from "./CallDoctorModal";
import { useTheme } from "@/hooks/useTheme";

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

// Education articles now fetched from database

export function DashboardHome({ patient, weeksPregnant, onNavigate }: DashboardHomeProps) {
  const { user } = useAuth();
  const { isDark, toggle: toggleTheme } = useTheme();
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

  const userName = user?.user_metadata?.full_name?.split(" ")[0] || "Mama";
  const monthYear = new Date().toISOString().slice(0, 7);
  const trimester = !weeksPregnant ? null : weeksPregnant <= 13 ? 1 : weeksPregnant <= 27 ? 2 : 3;
  const daysRemaining = weeksPregnant ? (40 - weeksPregnant) * 7 : null;
  const progressPct = weeksPregnant ? Math.min((weeksPregnant / 40) * 100, 100) : 0;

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

  useEffect(() => {
    if (patient) {
      fetchDailyInsight();
      fetchLatestCheckin();
      fetchLatestVitals();
      fetchDoctor();
      fetchCallUsage();
      fetchEducation();
    }
  }, [patient]);

  const fetchEducation = async () => {
    const { data } = await supabase.from("education_articles").select("*").eq("published", true).order("pregnancy_week", { ascending: true });
    // Filter to articles relevant to current week (±3 weeks) or show all if no week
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
      .from("health_checkins")
      .select("*")
      .eq("patient_id", patient.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data) setLatestCheckin(data);
  };

  const fetchLatestVitals = async () => {
    if (!patient) return;
    const { data } = await supabase
      .from("vitals")
      .select("*")
      .eq("patient_id", patient.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data) setLatestVitals(data);
  };

  const fetchDoctor = async () => {
    if (!patient) return;
    const { data } = await supabase
      .from("clinician_assignments")
      .select("clinician_id")
      .eq("patient_id", patient.id)
      .limit(1)
      .maybeSingle();
    if (data) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", data.clinician_id)
        .maybeSingle();
      setDoctorName(profile?.full_name || "Your Doctor/Midwife");
    }
  };

  const fetchCallUsage = async () => {
    if (!patient) return;
    const { count } = await supabase
      .from("call_usage")
      .select("*", { count: "exact", head: true })
      .eq("patient_id", patient.id)
      .eq("month_year", monthYear);
    setCallsUsed(count || 0);
  };

  const riskColor = patient?.risk_level === "high"
    ? "bg-destructive/12 text-destructive border-destructive/20"
    : patient?.risk_level === "medium"
    ? "bg-maternal-amber-light text-maternal-amber border-maternal-amber/20"
    : "bg-maternal-green-light text-accent border-accent/20";

  const trimmedInsight = dailyInsight
    ? dailyInsight.split(/[.!]/).filter(Boolean).slice(0, 2).join(". ").trim() + "."
    : null;

  const lastCheckinTime = latestCheckin
    ? new Date(latestCheckin.created_at).toLocaleDateString([], { month: "short", day: "numeric" })
    : null;

  return (
    <div className="max-w-md mx-auto pb-24 space-y-4">
      {/* Greeting with gradient background + theme toggle */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="gradient-maternal rounded-b-3xl px-5 pt-6 pb-5"
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-primary-foreground">Hi, {userName}</h1>
            <p className="text-xs text-primary-foreground/70 mt-0.5">
              {trimester ? `Trimester ${trimester}` : "Welcome"} · {new Date().toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {patient?.risk_level && (
              <span className="text-[10px] px-2.5 py-1 rounded-full font-semibold bg-primary-foreground/20 text-primary-foreground border border-primary-foreground/15">
                {patient.risk_level === "high" ? "High Risk" : patient.risk_level === "medium" ? "Medium Risk" : "Low Risk"}
              </span>
            )}
            <button
              onClick={toggleTheme}
              className="w-8 h-8 rounded-full bg-primary-foreground/20 flex items-center justify-center hover:bg-primary-foreground/30 transition-colors"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4 text-primary-foreground" /> : <Moon className="h-4 w-4 text-primary-foreground" />}
            </button>
          </div>
        </div>
      </motion.div>

      <div className="px-4 space-y-4">
        {/* Pregnancy Progress */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-card rounded-2xl border border-border p-4 shadow-sm"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl gradient-maternal flex items-center justify-center shadow-maternal shrink-0">
              <span className="text-2xl font-display font-bold text-primary-foreground">
                {weeksPregnant ?? "—"}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-semibold text-foreground">
                  Week {weeksPregnant ?? "—"}
                </span>
                {weeksPregnant && babySizes[weeksPregnant] && (
                  <span className="text-xs text-muted-foreground truncate">
                    · Baby is a {babySizes[weeksPregnant]}
                  </span>
                )}
              </div>
              <div className="mt-2 bg-muted rounded-full h-1.5 overflow-hidden">
                <motion.div
                  className="h-full rounded-full gradient-maternal"
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                />
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-[10px] text-muted-foreground">
                  {daysRemaining != null ? `${daysRemaining} days to go` : "Set your due date"}
                </span>
                <span className="text-[10px] text-muted-foreground">{Math.round(progressPct)}%</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Daily Tip */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-maternal-green-light rounded-2xl px-4 py-3 border border-accent/15"
        >
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-accent/15 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="h-4 w-4 text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-semibold text-accent uppercase tracking-wide">Today's Tip</span>
              {loadingInsight ? (
                <div className="h-4 bg-accent/10 rounded mt-1.5 animate-pulse w-3/4" />
              ) : (
                <p className="text-xs text-foreground mt-1 leading-relaxed">{trimmedInsight}</p>
              )}
            </div>
          </div>
        </motion.div>

        {/* Check-in CTA */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <button
            onClick={() => onNavigate("checkin")}
            className="w-full bg-card rounded-2xl border border-border p-4 flex items-center gap-3 hover:shadow-sm transition-shadow active:scale-[0.99]"
          >
            <div className="w-10 h-10 rounded-xl bg-maternal-coral-light flex items-center justify-center shrink-0">
              <Activity className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-semibold text-foreground">Daily Check-in</p>
              <p className="text-[10px] text-muted-foreground">
                {lastCheckinTime ? `Last: ${lastCheckinTime} · Score: ${latestCheckin?.wellbeing_score}/5` : "How are you feeling today?"}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
          </button>
        </motion.div>

        {/* Quick Stats: Wellbeing, Movement, Vitals */}
        {(latestCheckin || latestVitals) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-2 gap-3"
          >
            {latestCheckin && (
              <>
                <div className="bg-card rounded-2xl p-3.5 border border-border">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Heart className="h-3.5 w-3.5 text-primary" />
                    <span className="text-[10px] text-muted-foreground font-medium">Wellbeing</span>
                  </div>
                  <p className="text-xl font-display font-bold text-foreground">
                    {latestCheckin.wellbeing_score}<span className="text-xs font-normal text-muted-foreground">/5</span>
                  </p>
                </div>
                <div className="bg-card rounded-2xl p-3.5 border border-border">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Baby className="h-3.5 w-3.5 text-accent" />
                    <span className="text-[10px] text-muted-foreground font-medium">Movement</span>
                  </div>
                  <p className="text-sm font-semibold text-foreground capitalize mt-0.5">
                    {latestCheckin.fetal_movement || "N/A"}
                  </p>
                </div>
              </>
            )}
            {latestVitals && (
              <>
                {latestVitals.bp_systolic && (
                  <div className="bg-card rounded-2xl p-3.5 border border-border">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Droplets className="h-3.5 w-3.5 text-maternal-purple" />
                      <span className="text-[10px] text-muted-foreground font-medium">Blood Pressure</span>
                    </div>
                    <p className="text-lg font-display font-bold text-foreground">
                      {latestVitals.bp_systolic}<span className="text-xs font-normal text-muted-foreground">/{latestVitals.bp_diastolic}</span>
                    </p>
                  </div>
                )}
                {latestVitals.temperature && (
                  <div className="bg-card rounded-2xl p-3.5 border border-border">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Thermometer className="h-3.5 w-3.5 text-maternal-amber" />
                      <span className="text-[10px] text-muted-foreground font-medium">Temperature</span>
                    </div>
                    <p className="text-lg font-display font-bold text-foreground">
                      {latestVitals.temperature}<span className="text-xs font-normal text-muted-foreground">°C</span>
                    </p>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}

        {/* Education Section */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22 }}
        >
          <button
            onClick={() => setShowEducation(!showEducation)}
            className="w-full bg-maternal-purple-light rounded-2xl border border-maternal-purple/15 p-3.5 flex items-center gap-3 text-left"
          >
            <div className="w-8 h-8 rounded-xl bg-maternal-purple/15 flex items-center justify-center shrink-0">
              <BookOpen className="h-4 w-4 text-maternal-purple" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-foreground">Pregnancy Education</p>
              <p className="text-[10px] text-muted-foreground">Guides, tips & resources for every stage</p>
            </div>
            <ChevronRight className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${showEducation ? "rotate-90" : ""}`} />
          </button>
          {showEducation && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="mt-2 space-y-2"
            >
              {educationArticles.length === 0 ? (
                <p className="text-xs text-muted-foreground p-3">No education articles available yet. Check back soon!</p>
              ) : (
                educationArticles.map((article: any) => (
                  <div key={article.id} className="bg-card rounded-lg border border-border p-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                      <BookOpen className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground">{article.title}</p>
                      <p className="text-[10px] text-muted-foreground">{article.summary || `Week ${article.pregnancy_week}`}</p>
                    </div>
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium">{article.category}</span>
                    {article.external_link && (
                      <a href={article.external_link} target="_blank" rel="noopener noreferrer" className="text-[10px] text-primary hover:underline shrink-0">Read →</a>
                    )}
                  </div>
                ))
              )}
            </motion.div>
          )}
        </motion.div>

        {/* Danger Signs */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <button
            onClick={() => setShowDangerSigns(!showDangerSigns)}
            className="w-full bg-destructive/8 rounded-2xl border border-destructive/15 p-3.5 flex items-center gap-3 text-left"
          >
            <div className="w-8 h-8 rounded-xl bg-destructive/12 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-4 w-4 text-destructive" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-foreground">Pregnancy Danger Signs</p>
              <p className="text-[10px] text-muted-foreground">Know when to seek help immediately</p>
            </div>
            <ChevronRight className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${showDangerSigns ? "rotate-90" : ""}`} />
          </button>
          {showDangerSigns && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="mt-2 bg-card rounded-2xl border border-border p-4 space-y-2"
            >
              <p className="text-[10px] text-destructive font-semibold uppercase tracking-wide mb-2">
                Go to the hospital immediately if you experience:
              </p>
              {DANGER_SIGNS.map((sign, i) => (
                <div key={i} className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-destructive mt-1.5 shrink-0" />
                  <span className="text-xs text-foreground">{sign}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-border mt-3">
                <p className="text-[10px] text-muted-foreground">
                  If in doubt, always contact your healthcare provider. It's better to check than to wait.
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
          <p className="text-[10px] text-muted-foreground text-center mt-1.5">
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
