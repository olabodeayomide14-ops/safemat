import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { Progress } from "@/components/ui/progress";
import {
  Pill, Plus, Trash2, Check, Clock, Flame, Trophy,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

interface Medication {
  id: string;
  name: string;
  time_of_day: string;
  taken: boolean;
  date: string;
}

interface MedicationPageProps {
  patient: PatientData | null;
}

type MedTab = "today" | "progress";

export function MedicationPage({ patient }: MedicationPageProps) {
  const { user } = useAuth();
  const [meds, setMeds] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [timeOfDay, setTimeOfDay] = useState("morning");
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<MedTab>("today");
  const [streak, setStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    if (patient && user) {
      fetchMeds();
      fetchStreak();
    }
  }, [patient, user]);

  const fetchMeds = async () => {
    if (!user || !patient) return;
    const { data } = await supabase
      .from("medications")
      .select("*")
      .eq("patient_id", patient.id)
      .eq("date", today)
      .order("time_of_day", { ascending: true });
    setMeds((data as Medication[]) || []);
    setLoading(false);
  };

  const fetchStreak = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("streaks")
      .select("current_streak, longest_streak")
      .eq("user_id", user.id)
      .eq("streak_type", "medication")
      .maybeSingle();
    if (data) {
      setStreak(data.current_streak);
      setLongestStreak(data.longest_streak);
    }
  };

  const addMedication = async () => {
    if (!name.trim() || !user || !patient) return;
    setSaving(true);
    await supabase.from("medications").insert({
      patient_id: patient.id,
      user_id: user.id,
      name: name.trim(),
      time_of_day: timeOfDay,
      date: today,
    });
    setName("");
    setShowAdd(false);
    setSaving(false);
    fetchMeds();
    toast({ title: "Medication added" });
  };

  const toggleTaken = async (med: Medication) => {
    const newTaken = !med.taken;
    await supabase.from("medications").update({ taken: newTaken }).eq("id", med.id);
    setMeds(prev => prev.map(m => m.id === med.id ? { ...m, taken: newTaken } : m));
    if (newTaken) {
      toast({ title: "✅ Marked as taken!" });
    }
  };

  const deleteMed = async (id: string) => {
    await supabase.from("medications").delete().eq("id", id);
    setMeds(prev => prev.filter(m => m.id !== id));
    toast({ title: "Medication removed" });
  };

  const totalMeds = meds.length;
  const takenMeds = meds.filter(m => m.taken).length;
  const adherencePct = totalMeds > 0 ? Math.round((takenMeds / totalMeds) * 100) : 0;

  const timeGroups = {
    morning: meds.filter(m => m.time_of_day === "morning"),
    afternoon: meds.filter(m => m.time_of_day === "afternoon"),
    evening: meds.filter(m => m.time_of_day === "evening"),
    night: meds.filter(m => m.time_of_day === "night"),
  };

  const timeLabels: Record<string, { label: string; emoji: string }> = {
    morning: { label: "Morning", emoji: "🌅" },
    afternoon: { label: "Afternoon", emoji: "☀️" },
    evening: { label: "Evening", emoji: "🌇" },
    night: { label: "Night", emoji: "🌙" },
  };

  return (
    <div className="patient-container patient-safe-bottom">
      {/* Header */}
      <div className="px-4 pt-4 pb-2">
        <div className="patient-container-inner flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-maternal-purple-light flex items-center justify-center">
              <Pill className="h-5 w-5 text-maternal-purple" />
            </div>
            <div>
              <h2 className="patient-heading text-foreground">Medications</h2>
              <p className="patient-caption text-muted-foreground">
                {takenMeds}/{totalMeds} taken today
              </p>
            </div>
          </div>
          <Button onClick={() => setShowAdd(true)} size="sm" className="gradient-primary text-primary-foreground rounded-full h-9 px-4 text-xs">
            <Plus className="h-3.5 w-3.5 mr-1" /> Add
          </Button>
        </div>

        {/* Tab Bar */}
        <div className="patient-container-inner flex gap-1">
          {([
            { id: "today" as MedTab, label: "Today" },
            { id: "progress" as MedTab, label: "Progress" },
          ]).map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2.5 text-xs font-semibold text-center transition-colors border-b-2 ${
                activeTab === tab.id
                  ? "text-primary border-primary"
                  : "text-muted-foreground border-transparent hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="patient-content space-y-4">
        {activeTab === "today" && (
          <>
            {/* Adherence bar */}
            {totalMeds > 0 && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                className="bg-card rounded-2xl border border-border p-4"
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-semibold text-foreground">Today's Progress</span>
                  <span className="text-xs font-bold text-primary">{adherencePct}%</span>
                </div>
                <Progress value={adherencePct} className="h-2.5 rounded-full" />
                <p className="patient-caption text-muted-foreground mt-2">
                  {adherencePct === 100 ? "🎉 Perfect adherence!" : adherencePct >= 75 ? "Almost there, keep going!" : "Tap to mark medications as taken"}
                </p>
              </motion.div>
            )}

            {loading ? (
              <div className="flex justify-center py-12">
                <div className="w-8 h-8 rounded-full gradient-primary animate-pulse" />
              </div>
            ) : totalMeds === 0 ? (
              <div className="text-center py-16">
                <div className="w-12 h-12 rounded-2xl bg-maternal-purple-light flex items-center justify-center mx-auto mb-3">
                  <Pill className="h-5 w-5 text-maternal-purple" />
                </div>
                <p className="text-sm font-semibold text-foreground">No medications yet</p>
                <p className="patient-caption text-muted-foreground mt-1">Tap "Add" to track your medications</p>
              </div>
            ) : (
              Object.entries(timeGroups).map(([key, groupMeds]) => {
                if (groupMeds.length === 0) return null;
                const info = timeLabels[key];
                return (
                  <div key={key}>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                      {info.emoji} {info.label}
                    </p>
                    <div className="space-y-2">
                      {groupMeds.map(med => (
                        <motion.div
                          key={med.id}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`bg-card rounded-xl border p-3.5 flex items-center gap-3 ${
                            med.taken ? "border-accent/30 bg-accent/5" : "border-border"
                          }`}
                        >
                          <button
                            onClick={() => toggleTaken(med)}
                            className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                              med.taken
                                ? "bg-accent border-accent text-accent-foreground"
                                : "border-muted-foreground/30 hover:border-primary"
                            }`}
                          >
                            {med.taken && <Check className="h-4 w-4" />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm font-medium ${med.taken ? "text-muted-foreground line-through" : "text-foreground"}`}>
                              {med.name}
                            </p>
                            <p className="patient-caption text-muted-foreground capitalize">
                              <Clock className="inline h-2.5 w-2.5 mr-0.5" />{med.time_of_day}
                            </p>
                          </div>
                          <button onClick={() => deleteMed(med.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}

        {activeTab === "progress" && (
          <div className="space-y-4">
            {/* Streak card */}
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              className="bg-card rounded-2xl border border-border p-5"
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-destructive/10 flex items-center justify-center">
                  <Flame className="h-7 w-7 text-destructive" />
                </div>
                <div>
                  <p className="text-2xl font-display font-bold text-foreground">{streak}</p>
                  <p className="patient-caption text-muted-foreground">day streak · best {longestStreak}</p>
                </div>
              </div>
            </motion.div>

            {/* Today's adherence */}
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
              className="bg-card rounded-2xl border border-border p-5"
            >
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Today's Adherence</p>
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16">
                  <svg viewBox="0 0 64 64" className="w-16 h-16 -rotate-90">
                    <circle cx="32" cy="32" r="28" fill="none" stroke="hsl(var(--muted))" strokeWidth="5" />
                    <circle cx="32" cy="32" r="28" fill="none"
                      stroke="hsl(var(--accent))" strokeWidth="5" strokeLinecap="round"
                      strokeDasharray={`${adherencePct * 1.759} ${175.9 - adherencePct * 1.759}`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-lg font-bold text-foreground">{adherencePct}%</span>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{takenMeds} of {totalMeds} taken</p>
                  <p className="patient-caption text-muted-foreground">
                    {adherencePct === 100 ? "🎉 Perfect!" : adherencePct >= 75 ? "Almost there!" : "Keep going!"}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Badges */}
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="bg-card rounded-2xl border border-border p-5"
            >
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Badges</p>
              <div className="grid grid-cols-3 gap-3">
                <BadgeItem emoji="💊" label="First Med" unlocked={totalMeds > 0} />
                <BadgeItem emoji="🔥" label="3-Day Streak" unlocked={streak >= 3} />
                <BadgeItem emoji="⭐" label="7-Day Streak" unlocked={streak >= 7} />
                <BadgeItem emoji="🏆" label="30-Day Streak" unlocked={streak >= 30} />
                <BadgeItem emoji="💯" label="100% Today" unlocked={adherencePct === 100} />
                <BadgeItem emoji="👑" label="Med Master" unlocked={longestStreak >= 14} />
              </div>
            </motion.div>
          </div>
        )}
      </div>

      {/* Add Medication Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="sm:max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display">Add Medication</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="Medication name (e.g. Prenatal vitamins)" className="rounded-xl" />
            <Select value={timeOfDay} onValueChange={setTimeOfDay}>
              <SelectTrigger className="rounded-xl">
                <SelectValue placeholder="Time of day" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="morning">🌅 Morning</SelectItem>
                <SelectItem value="afternoon">☀️ Afternoon</SelectItem>
                <SelectItem value="evening">🌇 Evening</SelectItem>
                <SelectItem value="night">🌙 Night</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={addMedication} disabled={!name.trim() || saving} className="w-full gradient-primary text-primary-foreground rounded-xl h-11">
              {saving ? "Adding..." : "Add Medication"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BadgeItem({ emoji, label, unlocked }: { emoji: string; label: string; unlocked: boolean }) {
  return (
    <div className={`text-center p-3 rounded-xl border transition-all ${unlocked ? "bg-accent/10 border-accent/20" : "bg-muted/50 border-border opacity-40"}`}>
      <span className="text-xl">{emoji}</span>
      <p className="patient-caption font-medium text-foreground mt-1">{label}</p>
    </div>
  );
}
