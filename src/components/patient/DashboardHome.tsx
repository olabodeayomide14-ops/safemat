import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import { Heart, Sun, Moon, Sunset, Baby, Activity, Pill, BookOpen, Phone, ChevronDown, Sparkles, AlertTriangle, Apple } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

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

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return { text: "Good Morning", icon: Sun };
    if (h < 18) return { text: "Good Afternoon", icon: Sunset };
    return { text: "Good Evening", icon: Moon };
  };

  const greeting = getGreeting();
  const userName = user?.user_metadata?.full_name?.split(" ")[0] || "Mama";

  useEffect(() => {
    fetchDailyInsight();
    fetchMedications();
    fetchLatestCheckin();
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
      setDailyInsight("Stay hydrated and take your prenatal vitamins today! Your baby is growing beautifully. 🌸");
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
      .single();
    if (data) setLatestCheckin(data);
  };

  const toggleMed = async (medId: string, taken: boolean) => {
    await supabase.from("medications").update({ taken: !taken }).eq("id", medId);
    fetchMedications();
  };

  const riskColor = patient?.risk_level === "high" ? "bg-destructive text-destructive-foreground" :
    patient?.risk_level === "medium" ? "bg-maternal-amber text-primary-foreground" :
    "bg-maternal-green text-accent-foreground";

  const medAdherence = medications.length > 0
    ? Math.round((medications.filter(m => m.taken).length / medications.length) * 100)
    : 0;

  return (
    <div className="max-w-md mx-auto px-4 pt-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full gradient-maternal flex items-center justify-center">
            <Heart className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground font-display">Maternal</h1>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <greeting.icon className="h-3 w-3" /> {greeting.text}, {userName}
            </p>
          </div>
        </div>
        <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
          <Moon className="w-4 h-4 text-muted-foreground" />
        </div>
      </motion.div>

      {/* Pregnancy Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="gradient-maternal rounded-2xl p-5 text-primary-foreground mb-4 shadow-maternal-lg"
      >
        <div className="flex items-center justify-between mb-1">
          <p className="text-sm opacity-90">Your Pregnancy</p>
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${riskColor}`}>
            {patient?.risk_level === "low" ? "Low Risk" : patient?.risk_level === "medium" ? "Medium Risk" : "High Risk"}
          </span>
        </div>
        <h2 className="text-4xl font-display font-bold">
          {weeksPregnant ?? "--"} <span className="text-xl font-sans font-normal opacity-80">Weeks</span>
        </h2>
        <p className="text-sm opacity-80 mt-1">
          {weeksPregnant ? `${40 - weeksPregnant} weeks to go` : "Set your due date"}
        </p>
      </motion.div>

      {/* AI Daily Insight */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-maternal-green-light rounded-2xl p-4 mb-4 border border-accent/20"
      >
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-4 w-4 text-accent" />
          <span className="text-xs font-semibold text-accent">AI Daily Insight</span>
        </div>
        {loadingInsight ? (
          <div className="h-10 bg-accent/10 rounded-lg animate-pulse-gentle" />
        ) : (
          <p className="text-sm text-foreground leading-relaxed">{dailyInsight}</p>
        )}
      </motion.div>

      {/* Daily Check-in CTA */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-maternal-coral-light rounded-2xl p-4 mb-6 border border-primary/20"
      >
        <p className="text-sm font-semibold text-foreground mb-1">Daily Check-in</p>
        <p className="text-xs text-muted-foreground">How are you feeling today?</p>
      </motion.div>

      {/* Today's Overview */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
        <h3 className="text-sm font-semibold text-foreground mb-3">Today's Overview</h3>
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-card rounded-xl p-4 border border-border text-center">
            <Activity className="h-5 w-5 text-primary mx-auto mb-1" />
            <p className="text-xs text-muted-foreground">Wellbeing</p>
            <p className="text-2xl font-bold text-foreground">
              {latestCheckin?.wellbeing_score ?? "--"}<span className="text-sm font-normal text-muted-foreground">/5</span>
            </p>
          </div>
          <div className="bg-card rounded-xl p-4 border border-border text-center">
            <Baby className="h-5 w-5 text-accent mx-auto mb-1" />
            <p className="text-xs text-muted-foreground">Fetal Movement</p>
            <p className="text-lg font-bold text-foreground capitalize">
              {latestCheckin?.fetal_movement ?? "N/A"}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Medication Tracker */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-foreground">Medication Tracker</h3>
          <span className="text-xs text-muted-foreground">{medAdherence}% adherence</span>
        </div>
        {medications.length === 0 ? (
          <div className="bg-card rounded-xl p-4 border border-border text-center mb-6">
            <Pill className="h-5 w-5 text-muted-foreground mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">No medications tracked yet</p>
          </div>
        ) : (
          <div className="space-y-2 mb-6">
            {medications.map((med) => (
              <button
                key={med.id}
                onClick={() => toggleMed(med.id, med.taken)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-colors ${
                  med.taken ? "bg-maternal-green-light border-accent/20" : "bg-card border-border"
                }`}
              >
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  med.taken ? "border-accent bg-accent" : "border-muted-foreground"
                }`}>
                  {med.taken && <span className="text-accent-foreground text-xs">✓</span>}
                </div>
                <div className="text-left flex-1">
                  <p className="text-sm font-medium text-foreground">{med.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{med.time_of_day}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </motion.div>

      {/* Education Hub */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}>
        <h3 className="text-sm font-semibold text-foreground mb-3">Education Hub</h3>
        <div className="space-y-2 mb-6">
          {[
            { icon: Apple, label: "Nutrition Guidelines", color: "text-accent" },
            { icon: AlertTriangle, label: "Warning Signs", color: "text-destructive" },
          ].map(({ icon: Icon, label, color }) => (
            <div key={label} className="bg-card rounded-xl p-4 border border-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Icon className={`h-5 w-5 ${color}`} />
                <span className="text-sm font-medium text-foreground">{label}</span>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </div>
          ))}
        </div>
      </motion.div>

      {/* Emergency Button */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        <Button
          className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-2xl py-6 text-base font-semibold shadow-lg mb-6"
          onClick={() => toast({ title: "Connecting to your doctor...", description: "Please hold while we connect you." })}
        >
          <Phone className="mr-2 h-5 w-5" /> Call Doctor Now
        </Button>
      </motion.div>
    </div>
  );
}
