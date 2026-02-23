import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle, Loader2, ArrowRight, RotateCcw, ClipboardCheck } from "lucide-react";

type Severity = "mild" | "moderate" | "severe";

interface SymptomEntry {
  name: string;
  severity: Severity;
}

const DANGER_SYMPTOMS = [
  { label: "Headache", description: "Persistent or worsening headache" },
  { label: "Blurred Vision", description: "Changes in vision or seeing spots" },
  { label: "Swelling", description: "Face, hands, or sudden body swelling" },
  { label: "Abdominal Pain", description: "Cramping or sharp pains" },
  { label: "Nausea/Vomiting", description: "Persistent or severe" },
  { label: "Bleeding", description: "Any vaginal bleeding or spotting" },
  { label: "Fever", description: "Temperature above 38°C / 100.4°F" },
  { label: "Dizziness", description: "Feeling faint or lightheaded" },
  { label: "Reduced Movement", description: "Baby moving less than usual" },
  { label: "Breathlessness", description: "Difficulty breathing or chest tightness" },
  { label: "Chest Pain", description: "Any pain or pressure in chest" },
  { label: "Seizures", description: "Convulsions or fits" },
];

const SEVERITY_LABELS: Record<Severity, { label: string; color: string; bg: string }> = {
  mild: { label: "Mild", color: "text-accent", bg: "bg-maternal-green-light border-accent/20" },
  moderate: { label: "Moderate", color: "text-maternal-amber", bg: "bg-maternal-amber-light border-maternal-amber/20" },
  severe: { label: "Severe", color: "text-destructive", bg: "bg-destructive/8 border-destructive/20" },
};

const WELLBEING_OPTIONS = [
  { score: 1, label: "Very Low", emoji: "😔" },
  { score: 2, label: "Low", emoji: "😕" },
  { score: 3, label: "Okay", emoji: "😐" },
  { score: 4, label: "Good", emoji: "😊" },
  { score: 5, label: "Great", emoji: "😄" },
];

const FETAL_OPTIONS = [
  { value: "Very Active", label: "Very Active", desc: "More movement than usual", emoji: "🤸" },
  { value: "Normal", label: "Normal", desc: "Usual movement pattern", emoji: "👶" },
  { value: "Reduced", label: "Reduced", desc: "Less movement than usual", emoji: "⚠️" },
  { value: "None Felt", label: "None Felt", desc: "No movement detected", emoji: "🚨" },
];

interface CheckInPageProps {
  patient: PatientData | null;
}

export function CheckInPage({ patient }: CheckInPageProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [wellbeing, setWellbeing] = useState(3);
  const [selectedSymptoms, setSelectedSymptoms] = useState<SymptomEntry[]>([]);
  const [fetalMovement, setFetalMovement] = useState("Normal");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);

  const toggleSymptom = (name: string) => {
    setSelectedSymptoms(prev => {
      const exists = prev.find(s => s.name === name);
      if (exists) return prev.filter(s => s.name !== name);
      return [...prev, { name, severity: "mild" as Severity }];
    });
  };

  const setSeverityFn = (name: string, severity: Severity) => {
    setSelectedSymptoms(prev =>
      prev.map(s => s.name === name ? { ...s, severity } : s)
    );
  };

  const handleSubmit = async () => {
    if (!user || !patient) return;
    setSubmitting(true);
    setAnalysis(null);

    try {
      const weeks = patient.due_date
        ? Math.max(0, 40 - Math.ceil((new Date(patient.due_date).getTime() - Date.now()) / (7 * 24 * 60 * 60 * 1000)))
        : null;

      const symptomDescriptions = selectedSymptoms.map(s => `${s.name} (${s.severity})`).join(", ");

      const { data: aiResult } = await supabase.functions.invoke("ai-chat", {
        body: {
          type: "risk-analysis",
          messages: [{
            role: "user",
            content: `Patient check-in: Wellbeing ${wellbeing}/5. Symptoms: ${symptomDescriptions || "None"}. Fetal movement: ${fetalMovement}. Notes: ${notes || "None"}. Gestational age: ${weeks || "unknown"} weeks.`,
          }],
        },
      });

      const riskLevel = aiResult?.risk_level || "low";

      await supabase.from("health_checkins").insert({
        patient_id: patient.id,
        user_id: user.id,
        wellbeing_score: wellbeing,
        symptoms: selectedSymptoms.map(s => `${s.name}:${s.severity}`),
        fetal_movement: fetalMovement.toLowerCase(),
        notes,
        risk_level: riskLevel,
        ai_analysis: aiResult?.summary || null,
      });

      setAnalysis(aiResult);
      toast({ title: "Check-in recorded" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setStep(0);
    setWellbeing(3);
    setSelectedSymptoms([]);
    setFetalMovement("Normal");
    setNotes("");
    setAnalysis(null);
  };

  const stepTitles = ["Wellbeing", "Symptoms", "Movement", "Notes"];

  // Result screen
  if (analysis) {
    const isHigh = analysis.risk_level === "high";
    const isMedium = analysis.risk_level === "medium";

    return (
      <div className="patient-container patient-safe-bottom">
        <div className="patient-content">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
            <div className={`rounded-2xl p-5 border ${
              isHigh ? "bg-destructive/8 border-destructive/20" :
              isMedium ? "bg-maternal-amber-light border-maternal-amber/20" :
              "bg-maternal-green-light border-accent/20"
            }`}>
              <div className="flex items-center gap-2.5 mb-3">
                {isHigh ? <AlertTriangle className="h-5 w-5 text-destructive" /> : <CheckCircle className="h-5 w-5 text-accent" />}
                <h2 className="text-lg font-display font-bold capitalize text-foreground">
                  {analysis.risk_level} Risk
                </h2>
              </div>
              <p className="patient-body text-foreground mb-4 leading-relaxed">{analysis.summary}</p>
              {analysis.recommendations && (
                <div className="space-y-2">
                  {analysis.recommendations.map((r: string, i: number) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs text-foreground">
                      <div className="w-1.5 h-1.5 rounded-full bg-foreground/30 mt-1.5 shrink-0" />
                      <span>{r}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {isHigh && (
              <div className="bg-destructive/8 border border-destructive/20 rounded-2xl p-4">
                <p className="text-xs text-destructive font-semibold">
                  Please contact your doctor/midwife immediately or go to the nearest hospital.
                </p>
              </div>
            )}
            <Button onClick={resetForm} className="w-full gradient-primary text-primary-foreground rounded-2xl h-12">
              <RotateCcw className="mr-2 h-4 w-4" /> New Check-in
            </Button>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="patient-container patient-safe-bottom">
      {/* Header */}
      <div className="px-4 pt-4 pb-2">
        <div className="patient-container-inner flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center">
            <ClipboardCheck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="patient-heading text-foreground">Daily Check-in</h2>
            <p className="patient-caption text-muted-foreground">Step {step + 1} of 4 · {stepTitles[step]}</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="patient-container-inner flex items-center gap-1.5 mb-2">
          {[0, 1, 2, 3].map(i => (
            <button
              key={i}
              onClick={() => i < step && setStep(i)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === step ? "w-10 bg-primary" : i < step ? "w-6 bg-primary/40 cursor-pointer" : "w-6 bg-border"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="patient-content">
        <AnimatePresence mode="wait">
          {/* Step 0: Wellbeing */}
          {step === 0 && (
            <motion.div key="s0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <div className="text-center mb-2">
                <h3 className="patient-section-title text-foreground">How are you feeling?</h3>
                <p className="patient-caption text-muted-foreground mt-1">Rate your overall wellbeing today</p>
              </div>
              <div className="space-y-2">
                {WELLBEING_OPTIONS.map(({ score, label, emoji }) => (
                  <button
                    key={score}
                    onClick={() => setWellbeing(score)}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border transition-all ${
                      score === wellbeing
                        ? "gradient-primary text-primary-foreground shadow-maternal border-transparent"
                        : "bg-card border-border text-foreground hover:border-primary/30"
                    }`}
                  >
                    <span className="text-lg">{emoji}</span>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                      score === wellbeing ? "bg-primary-foreground/20" : "bg-muted"
                    }`}>
                      {score}
                    </div>
                    <span className="text-sm font-medium">{label}</span>
                  </button>
                ))}
              </div>
              <Button onClick={() => setStep(1)} className="w-full gradient-primary text-primary-foreground rounded-2xl h-12">
                Next <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </motion.div>
          )}

          {/* Step 1: Symptoms with severity */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <div className="text-center mb-2">
                <h3 className="patient-section-title text-foreground">Any symptoms?</h3>
                <p className="patient-caption text-muted-foreground mt-1">
                  Tap to select, then grade severity
                </p>
              </div>
              <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                {DANGER_SYMPTOMS.map(({ label, description }) => {
                  const entry = selectedSymptoms.find(s => s.name === label);
                  const isSelected = !!entry;
                  return (
                    <div key={label}>
                      <button
                        onClick={() => toggleSymptom(label)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left ${
                          isSelected
                            ? "bg-primary/8 border-primary/25"
                            : "bg-card border-border hover:border-primary/20"
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                          isSelected ? "border-primary bg-primary" : "border-muted-foreground/30"
                        }`}>
                          {isSelected && <span className="text-primary-foreground text-[10px] font-bold">✓</span>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">{label}</p>
                          <p className="patient-caption text-muted-foreground">{description}</p>
                        </div>
                      </button>
                      {isSelected && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="flex gap-2 mt-1.5 ml-8"
                        >
                          {(["mild", "moderate", "severe"] as Severity[]).map(sev => {
                            const s = SEVERITY_LABELS[sev];
                            return (
                              <button
                                key={sev}
                                onClick={() => setSeverityFn(label, sev)}
                                className={`flex-1 py-1.5 rounded-lg text-[10px] font-semibold border transition-all ${
                                  entry?.severity === sev
                                    ? `${s.bg} ${s.color}`
                                    : "bg-card border-border text-muted-foreground"
                                }`}
                              >
                                {s.label}
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setStep(0)} variant="outline" className="flex-1 rounded-2xl h-12">Back</Button>
                <Button onClick={() => setStep(2)} className="flex-1 gradient-primary text-primary-foreground rounded-2xl h-12">
                  {selectedSymptoms.length === 0 ? "No symptoms" : "Next"} <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Fetal Movement */}
          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <div className="text-center mb-2">
                <h3 className="patient-section-title text-foreground">Baby's movement</h3>
                <p className="patient-caption text-muted-foreground mt-1">How active has your baby been today?</p>
              </div>
              <div className="space-y-2">
                {FETAL_OPTIONS.map(({ value, label, desc, emoji }) => {
                  const isDanger = value === "Reduced" || value === "None Felt";
                  return (
                    <button
                      key={value}
                      onClick={() => setFetalMovement(value)}
                      className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border transition-all text-left ${
                        fetalMovement === value
                          ? isDanger
                            ? "bg-destructive/8 border-destructive/25 shadow-sm"
                            : "gradient-primary text-primary-foreground shadow-maternal border-transparent"
                          : "bg-card border-border hover:border-primary/20"
                      }`}
                    >
                      <span className="text-lg">{emoji}</span>
                      <div className="flex-1">
                        <p className={`text-sm font-medium ${fetalMovement === value && !isDanger ? "text-primary-foreground" : "text-foreground"}`}>
                          {label}
                        </p>
                        <p className={`patient-caption ${fetalMovement === value && !isDanger ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                          {desc}
                        </p>
                      </div>
                      {isDanger && fetalMovement === value && (
                        <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
              {(fetalMovement === "Reduced" || fetalMovement === "None Felt") && (
                <div className="bg-destructive/8 border border-destructive/15 rounded-xl p-3">
                  <p className="text-xs text-destructive font-medium">
                    Reduced or absent movement should be reported to your healthcare provider right away.
                  </p>
                </div>
              )}
              <div className="flex gap-2">
                <Button onClick={() => setStep(1)} variant="outline" className="flex-1 rounded-2xl h-12">Back</Button>
                <Button onClick={() => setStep(3)} className="flex-1 gradient-primary text-primary-foreground rounded-2xl h-12">
                  Next <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Notes + Review + Submit */}
          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <div className="text-center mb-2">
                <h3 className="patient-section-title text-foreground">Additional notes</h3>
                <p className="patient-caption text-muted-foreground mt-1">Optional notes for your record</p>
              </div>
              <Textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Anything else you'd like to note..."
                className="rounded-xl border-border"
                rows={3}
              />

              {/* Summary */}
              <div className="bg-card rounded-2xl p-4 border border-border space-y-2.5">
                <h4 className="text-xs font-semibold text-foreground uppercase tracking-wide mb-2">Summary</h4>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Wellbeing</span>
                  <span className="font-medium text-foreground">{wellbeing}/5 — {WELLBEING_OPTIONS[wellbeing - 1]?.label}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Symptoms</span>
                  <span className="font-medium text-foreground">
                    {selectedSymptoms.length === 0 ? "None" : `${selectedSymptoms.length} reported`}
                  </span>
                </div>
                {selectedSymptoms.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedSymptoms.map(s => {
                      const sev = SEVERITY_LABELS[s.severity];
                      return (
                        <span key={s.name} className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${sev.bg} ${sev.color}`}>
                          {s.name} · {sev.label}
                        </span>
                      );
                    })}
                  </div>
                )}
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Baby Movement</span>
                  <span className="font-medium text-foreground">{fetalMovement}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button onClick={() => setStep(2)} variant="outline" className="flex-1 rounded-2xl h-12">Back</Button>
                <Button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex-1 gradient-primary text-primary-foreground rounded-2xl h-12"
                >
                  {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</> : "Submit"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
