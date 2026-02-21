import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { ClipboardCheck, AlertTriangle, CheckCircle, Loader2 } from "lucide-react";

const SYMPTOMS = [
  "Headache", "Blurred Vision", "Swelling (hands/face)", "Abdominal Pain",
  "Nausea/Vomiting", "Bleeding", "Fever", "Dizziness",
  "Reduced Fetal Movement", "Shortness of Breath", "Chest Pain", "Severe Fatigue",
];

const FETAL_OPTIONS = ["Very Active", "Normal", "Reduced", "None Felt"];

interface CheckInPageProps {
  patient: PatientData | null;
}

export function CheckInPage({ patient }: CheckInPageProps) {
  const { user } = useAuth();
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
      // Get AI risk analysis
      const { data: aiResult } = await supabase.functions.invoke("ai-chat", {
        body: {
          type: "risk-analysis",
          messages: [{
            role: "user",
            content: `Patient check-in: Wellbeing ${wellbeing}/5. Symptoms: ${symptoms.join(", ") || "None"}. Fetal movement: ${fetalMovement}. Notes: ${notes || "None"}. Gestational age: ${40 - Math.ceil((new Date(patient.due_date!).getTime() - Date.now()) / (7 * 24 * 60 * 60 * 1000))} weeks.`,
          }],
        },
      });

      const riskLevel = aiResult?.risk_level || "low";

      // Save check-in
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

  if (analysis) {
    const riskColors = {
      low: "bg-maternal-green-light border-accent/30 text-accent",
      medium: "bg-maternal-amber-light border-maternal-amber/30 text-maternal-amber",
      high: "bg-destructive/10 border-destructive/30 text-destructive",
    };
    const rc = riskColors[analysis.risk_level as keyof typeof riskColors] || riskColors.low;

    return (
      <div className="max-w-md mx-auto px-4 pt-6">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <div className={`rounded-2xl p-6 border ${rc} mb-4`}>
            <div className="flex items-center gap-2 mb-3">
              {analysis.risk_level === "high" ? (
                <AlertTriangle className="h-6 w-6" />
              ) : (
                <CheckCircle className="h-6 w-6" />
              )}
              <h2 className="text-xl font-display font-bold capitalize">
                {analysis.risk_level} Risk
              </h2>
            </div>
            <p className="text-sm mb-4">{analysis.summary}</p>
            {analysis.recommendations && (
              <div>
                <p className="text-xs font-semibold mb-2">Recommendations:</p>
                <ul className="space-y-1">
                  {analysis.recommendations.map((r: string, i: number) => (
                    <li key={i} className="text-xs flex items-start gap-2">
                      <span>•</span> {r}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <Button
            onClick={() => setAnalysis(null)}
            className="w-full gradient-maternal text-primary-foreground"
          >
            New Check-in
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 pt-6">
      <h2 className="text-xl font-display font-bold text-foreground mb-1">Daily Check-in</h2>
      <p className="text-sm text-muted-foreground mb-6">How are you feeling today?</p>

      {/* Wellbeing Slider */}
      <div className="mb-6">
        <Label className="text-sm font-semibold">Wellbeing: {wellbeing}/5</Label>
        <div className="flex gap-2 mt-2">
          {[1, 2, 3, 4, 5].map(n => (
            <button
              key={n}
              onClick={() => setWellbeing(n)}
              className={`flex-1 py-3 rounded-xl text-lg font-bold transition-colors ${
                n <= wellbeing
                  ? "gradient-maternal text-primary-foreground"
                  : "bg-secondary text-secondary-foreground"
              }`}
            >
              {n === 1 ? "😔" : n === 2 ? "😕" : n === 3 ? "😐" : n === 4 ? "🙂" : "😊"}
            </button>
          ))}
        </div>
      </div>

      {/* Symptoms */}
      <div className="mb-6">
        <Label className="text-sm font-semibold">Symptoms</Label>
        <div className="flex flex-wrap gap-2 mt-2">
          {SYMPTOMS.map(s => (
            <button
              key={s}
              onClick={() => toggleSymptom(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                symptoms.includes(s)
                  ? "gradient-maternal text-primary-foreground border-transparent"
                  : "bg-secondary text-secondary-foreground border-border"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Fetal Movement */}
      <div className="mb-6">
        <Label className="text-sm font-semibold">Fetal Movement</Label>
        <div className="grid grid-cols-2 gap-2 mt-2">
          {FETAL_OPTIONS.map(opt => (
            <button
              key={opt}
              onClick={() => setFetalMovement(opt)}
              className={`py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                fetalMovement === opt
                  ? "gradient-maternal text-primary-foreground border-transparent"
                  : "bg-secondary text-secondary-foreground border-border"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* Notes */}
      <div className="mb-6">
        <Label className="text-sm font-semibold">Notes</Label>
        <Textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Anything else you'd like to share..."
          className="mt-2"
          rows={3}
        />
      </div>

      <Button
        onClick={handleSubmit}
        disabled={submitting}
        className="w-full gradient-maternal text-primary-foreground py-6 rounded-2xl text-base font-semibold"
      >
        {submitting ? (
          <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Analyzing...</>
        ) : (
          <><ClipboardCheck className="mr-2 h-5 w-5" /> Submit Check-in</>
        )}
      </Button>
    </div>
  );
}
