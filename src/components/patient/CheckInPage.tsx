import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle, Loader2, ArrowRight, RotateCcw } from "lucide-react";

const SYMPTOMS = [
  { label: "Headache", emoji: "🤕" },
  { label: "Blurred Vision", emoji: "👁️" },
  { label: "Swelling", emoji: "🫧" },
  { label: "Abdominal Pain", emoji: "😣" },
  { label: "Nausea", emoji: "🤢" },
  { label: "Bleeding", emoji: "🩸" },
  { label: "Fever", emoji: "🌡️" },
  { label: "Dizziness", emoji: "😵‍💫" },
  { label: "Reduced Movement", emoji: "👶" },
  { label: "Breathlessness", emoji: "😮‍💨" },
  { label: "Chest Pain", emoji: "💔" },
  { label: "Fatigue", emoji: "😴" },
];

const WELLBEING_EMOJIS = [
  { score: 1, emoji: "😔", label: "Bad" },
  { score: 2, emoji: "😕", label: "Low" },
  { score: 3, emoji: "😐", label: "Okay" },
  { score: 4, emoji: "🙂", label: "Good" },
  { score: 5, emoji: "😊", label: "Great" },
];

const FETAL_OPTIONS = [
  { value: "Very Active", emoji: "🤸", label: "Very Active" },
  { value: "Normal", emoji: "👶", label: "Normal" },
  { value: "Reduced", emoji: "😟", label: "Reduced" },
  { value: "None Felt", emoji: "⚠️", label: "None Felt" },
];

interface CheckInPageProps {
  patient: PatientData | null;
}

export function CheckInPage({ patient }: CheckInPageProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(0); // 0=wellbeing, 1=symptoms, 2=fetal, 3=notes, 4=review
  const [wellbeing, setWellbeing] = useState(3);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [fetalMovement, setFetalMovement] = useState("Normal");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);

  const toggleSymptom = (s: string) => {
    setSymptoms(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  };

  const handleSubmit = async () => {
    if (!user || !patient) return;
    setSubmitting(true);
    setAnalysis(null);

    try {
      const weeks = patient.due_date
        ? Math.max(0, 40 - Math.ceil((new Date(patient.due_date).getTime() - Date.now()) / (7 * 24 * 60 * 60 * 1000)))
        : null;

      const { data: aiResult } = await supabase.functions.invoke("ai-chat", {
        body: {
          type: "risk-analysis",
          messages: [{
            role: "user",
            content: `Patient check-in: Wellbeing ${wellbeing}/5. Symptoms: ${symptoms.join(", ") || "None"}. Fetal movement: ${fetalMovement}. Notes: ${notes || "None"}. Gestational age: ${weeks || "unknown"} weeks.`,
          }],
        },
      });

      const riskLevel = aiResult?.risk_level || "low";

      await supabase.from("health_checkins").insert({
        patient_id: patient.id,
        user_id: user.id,
        wellbeing_score: wellbeing,
        symptoms,
        fetal_movement: fetalMovement.toLowerCase(),
        notes,
        risk_level: riskLevel,
        ai_analysis: aiResult?.summary || null,
      });

      setAnalysis(aiResult);
      toast({ title: "Check-in recorded! ✓" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setStep(0);
    setWellbeing(3);
    setSymptoms([]);
    setFetalMovement("Normal");
    setNotes("");
    setAnalysis(null);
  };

  // Result screen
  if (analysis) {
    const isHigh = analysis.risk_level === "high";
    const isMedium = analysis.risk_level === "medium";

    return (
      <div className="max-w-md mx-auto px-4 pt-6 pb-24">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <div className={`rounded-2xl p-6 border mb-4 ${
            isHigh ? "bg-destructive/10 border-destructive/30" :
            isMedium ? "bg-maternal-amber-light border-maternal-amber/30" :
            "bg-maternal-green-light border-accent/30"
          }`}>
            <div className="flex items-center gap-2 mb-3">
              {isHigh ? <AlertTriangle className="h-6 w-6 text-destructive" /> : <CheckCircle className="h-6 w-6 text-accent" />}
              <h2 className="text-xl font-display font-bold capitalize text-foreground">
                {analysis.risk_level} Risk
              </h2>
            </div>
            <p className="text-sm text-foreground mb-4">{analysis.summary}</p>
            {analysis.recommendations && (
              <div className="space-y-2">
                {analysis.recommendations.map((r: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-foreground">
                    <span className="shrink-0 mt-0.5">💡</span>
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <Button onClick={resetForm} className="w-full gradient-maternal text-primary-foreground rounded-2xl py-5">
            <RotateCcw className="mr-2 h-4 w-4" /> New Check-in
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 pt-6 pb-24">
      {/* Progress dots */}
      <div className="flex items-center gap-1 mb-6 justify-center">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className={`h-1.5 rounded-full transition-all ${
            i === step ? "w-6 bg-primary" : i < step ? "w-4 bg-primary/40" : "w-4 bg-border"
          }`} />
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Step 0: Wellbeing */}
        {step === 0 && (
          <motion.div key="step0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <h2 className="text-lg font-display font-bold text-foreground text-center mb-1">How are you feeling?</h2>
            <p className="text-xs text-muted-foreground text-center mb-6">Tap to rate your wellbeing today</p>
            <div className="flex gap-2 justify-center mb-8">
              {WELLBEING_EMOJIS.map(({ score, emoji, label }) => (
                <button
                  key={score}
                  onClick={() => setWellbeing(score)}
                  className={`flex flex-col items-center gap-1 p-3 rounded-2xl transition-all ${
                    score === wellbeing
                      ? "gradient-maternal shadow-maternal scale-110"
                      : "bg-card border border-border"
                  }`}
                >
                  <span className="text-2xl">{emoji}</span>
                  <span className={`text-[10px] font-medium ${score === wellbeing ? "text-primary-foreground" : "text-muted-foreground"}`}>{label}</span>
                </button>
              ))}
            </div>
            <Button onClick={() => setStep(1)} className="w-full gradient-maternal text-primary-foreground rounded-2xl py-5">
              Next <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </motion.div>
        )}

        {/* Step 1: Symptoms */}
        {step === 1 && (
          <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <h2 className="text-lg font-display font-bold text-foreground text-center mb-1">Any symptoms?</h2>
            <p className="text-xs text-muted-foreground text-center mb-4">Select all that apply (or skip if none)</p>
            <div className="grid grid-cols-3 gap-2 mb-6">
              {SYMPTOMS.map(({ label, emoji }) => (
                <button
                  key={label}
                  onClick={() => toggleSymptom(label)}
                  className={`flex flex-col items-center gap-1 p-3 rounded-xl text-center transition-all ${
                    symptoms.includes(label)
                      ? "gradient-maternal text-primary-foreground shadow-maternal"
                      : "bg-card border border-border"
                  }`}
                >
                  <span className="text-lg">{emoji}</span>
                  <span className="text-[9px] font-medium leading-tight">{label}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setStep(0)} variant="outline" className="flex-1 rounded-2xl py-5">Back</Button>
              <Button onClick={() => setStep(2)} className="flex-1 gradient-maternal text-primary-foreground rounded-2xl py-5">
                Next <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* Step 2: Fetal Movement */}
        {step === 2 && (
          <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <h2 className="text-lg font-display font-bold text-foreground text-center mb-1">Baby's movement?</h2>
            <p className="text-xs text-muted-foreground text-center mb-6">How active is baby today?</p>
            <div className="grid grid-cols-2 gap-3 mb-8">
              {FETAL_OPTIONS.map(({ value, emoji, label }) => (
                <button
                  key={value}
                  onClick={() => setFetalMovement(value)}
                  className={`flex items-center gap-2 p-4 rounded-2xl transition-all ${
                    fetalMovement === value
                      ? "gradient-maternal text-primary-foreground shadow-maternal"
                      : "bg-card border border-border"
                  }`}
                >
                  <span className="text-xl">{emoji}</span>
                  <span className="text-sm font-medium">{label}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setStep(1)} variant="outline" className="flex-1 rounded-2xl py-5">Back</Button>
              <Button onClick={() => setStep(3)} className="flex-1 gradient-maternal text-primary-foreground rounded-2xl py-5">
                Next <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* Step 3: Notes + Submit */}
        {step === 3 && (
          <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <h2 className="text-lg font-display font-bold text-foreground text-center mb-1">Anything else?</h2>
            <p className="text-xs text-muted-foreground text-center mb-4">Optional notes for your record</p>
            <Textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="How you're feeling, questions for your doctor/midwife..."
              className="mb-6 rounded-xl"
              rows={4}
            />

            {/* Summary */}
            <div className="bg-card rounded-2xl p-4 border border-border mb-4 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Wellbeing</span>
                <span className="font-medium">{WELLBEING_EMOJIS[wellbeing - 1]?.emoji} {wellbeing}/5</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Symptoms</span>
                <span className="font-medium">{symptoms.length === 0 ? "None 🎉" : symptoms.length + " selected"}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Baby Movement</span>
                <span className="font-medium">{fetalMovement}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={() => setStep(2)} variant="outline" className="flex-1 rounded-2xl py-5">Back</Button>
              <Button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 gradient-maternal text-primary-foreground rounded-2xl py-5"
              >
                {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</> : "Submit ✨"}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
