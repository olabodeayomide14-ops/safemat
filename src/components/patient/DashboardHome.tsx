import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import { Heart, Sun, Moon, Sunset, Baby, Activity, Pill, Phone, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { CallDoctorModal } from "./CallDoctorModal";

interface DashboardHomeProps {
  patient: PatientData | null;
  weeksPregnant: number | null;
}

export function DashboardHome({ patient, weeksPregnant }: DashboardHomeProps) {
  const { user } = useAuth();
  const [dailyInsight, setDailyInsight] = useState<string | null>(null);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [medications, setMedications] = useState<any[]>([]);
  const [latestCheckin, setLatestCheckin] = useState<any>(null);
  const [showCallModal, setShowCallModal] = useState(false);
  const [callsUsed, setCallsUsed] = useState(0);
  const [doctorName, setDoctorName] = useState("Your Doctor/Midwife");

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return { text: "Good Morning", icon: Sun, emoji: "☀️" };
    if (h < 18) return { text: "Good Afternoon", icon: Sunset, emoji: "🌤️" };
    return { text: "Good Evening", icon: Moon, emoji: "🌙" };
  };

  const greeting = getGreeting();
  const userName = user?.user_metadata?.full_name?.split(" ")[0] || "Mama";
  const monthYear = new Date().toISOString().slice(0, 7);

  useEffect(() => {
    if (patient) {
      fetchDailyInsight();
      fetchMedications();
      fetchLatestCheckin();
      fetchDoctor();
      fetchCallUsage();
    }
  }, [patient]);

  const fetchDailyInsight = async () => {
    setLoadingInsight(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-chat", {
        body: { type: "daily-insight", gestationalWeeks: weeksPregnant || 28 },
      });
      if (error) throw error;
      setDailyInsight(data.content);
    } catch {
      setDailyInsight("Stay hydrated and take your prenatal vitamins today! 🌸");
    } finally {
      setLoadingInsight(false);
    }
  };

  const fetchMedications = async () => {
    if (!patient) return;
    const today = new Date().toISOString().split("T")[0];
    const { data } = await supabase
      .from("medications")
      .select("*")
      .eq("patient_id", patient.id)
      .eq("date", today);
    setMedications(data || []);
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

  const toggleMed = async (medId: string, taken: boolean) => {
    await supabase.from("medications").update({ taken: !taken }).eq("id", medId);
    fetchMedications();
  };

  const riskBadge = patient?.risk_level === "high"
    ? { label: "High Risk", bg: "bg-destructive/15 text-destructive" }
    : patient?.risk_level === "medium"
    ? { label: "Medium Risk", bg: "bg-maternal-amber/15 text-maternal-amber" }
    : { label: "Low Risk", bg: "bg-accent/15 text-accent" };

  // Trim daily insight to max ~2 sentences
  const trimmedInsight = dailyInsight
    ? dailyInsight.split(/[.!]/).filter(Boolean).slice(0, 2).join(". ").trim() + "."
    : null;

  return (
    <div className="max-w-md mx-auto px-4 pt-6 pb-24">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-5">
        <div>
          <p className="text-xs text-muted-foreground">{greeting.emoji} {greeting.text}</p>
          <h1 className="text-xl font-display font-bold text-foreground">Hi, {userName}</h1>
        </div>
        <div className="w-10 h-10 rounded-full gradient-maternal flex items-center justify-center shadow-maternal">
          <Heart className="w-5 h-5 text-primary-foreground" />
        </div>
      </motion.div>

      {/* Pregnancy Progress */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="gradient-maternal rounded-2xl p-5 text-primary-foreground mb-4 shadow-maternal-lg relative overflow-hidden"
      >
        <div className="absolute top-3 right-3">
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${riskBadge.bg}`}>
            {riskBadge.label}
          </span>
        </div>
        <p className="text-xs opacity-80 mb-1">Week</p>
        <h2 className="text-5xl font-display font-bold leading-none">
          {weeksPregnant ?? "--"}
        </h2>
        <p className="text-sm opacity-80 mt-2">
          {weeksPregnant ? `${40 - weeksPregnant} weeks to go • ${weeksPregnant <= 13 ? "1st" : weeksPregnant <= 27 ? "2nd" : "3rd"} trimester` : "Set your due date"}
        </p>
        {/* Progress bar */}
        {weeksPregnant && (
          <div className="mt-3 bg-primary-foreground/20 rounded-full h-1.5">
            <div
              className="bg-primary-foreground rounded-full h-1.5 transition-all"
              style={{ width: `${Math.min((weeksPregnant / 40) * 100, 100)}%` }}
            />
          </div>
        )}
      </motion.div>

      {/* AI Tip - brief */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="bg-maternal-green-light rounded-2xl px-4 py-3 mb-4 border border-accent/20"
      >
        <div className="flex items-start gap-2">
          <Sparkles className="h-4 w-4 text-accent mt-0.5 shrink-0" />
          <div>
            <span className="text-[10px] font-semibold text-accent">Today's Tip</span>
            {loadingInsight ? (
              <div className="h-4 bg-accent/10 rounded mt-1 animate-pulse-gentle w-48" />
            ) : (
              <p className="text-xs text-foreground mt-0.5 leading-relaxed">{trimmedInsight}</p>
            )}
          </div>
        </div>
      </motion.div>

      {/* Quick Stats */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-card rounded-2xl p-4 border border-border text-center">
            <Activity className="h-4 w-4 text-primary mx-auto mb-1.5" />
            <p className="text-[10px] text-muted-foreground">Wellbeing</p>
            <p className="text-2xl font-bold text-foreground">
              {latestCheckin?.wellbeing_score ?? "--"}<span className="text-xs font-normal text-muted-foreground">/5</span>
            </p>
          </div>
          <div className="bg-card rounded-2xl p-4 border border-border text-center">
            <Baby className="h-4 w-4 text-accent mx-auto mb-1.5" />
            <p className="text-[10px] text-muted-foreground">Baby Movement</p>
            <p className="text-sm font-bold text-foreground capitalize mt-1">
              {latestCheckin?.fetal_movement ?? "N/A"}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Medications */}
      {medications.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Today's Meds</h3>
          <div className="space-y-1.5 mb-4">
            {medications.map(med => (
              <button
                key={med.id}
                onClick={() => toggleMed(med.id, med.taken)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all ${
                  med.taken ? "bg-maternal-green-light border-accent/20" : "bg-card border-border"
                }`}
              >
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  med.taken ? "border-accent bg-accent" : "border-muted-foreground"
                }`}>
                  {med.taken && <span className="text-accent-foreground text-[10px]">✓</span>}
                </div>
                <div className="text-left flex-1">
                  <p className="text-sm font-medium text-foreground">{med.name}</p>
                  <p className="text-[10px] text-muted-foreground capitalize">{med.time_of_day}</p>
                </div>
                <Pill className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Call Doctor */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
        <Button
          className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-2xl py-5 text-sm font-semibold shadow-lg"
          onClick={() => setShowCallModal(true)}
        >
          <Phone className="mr-2 h-4 w-4" /> Call Doctor/Midwife Now
        </Button>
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
