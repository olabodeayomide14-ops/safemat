import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { Activity, Heart, Thermometer, Droplets, Plus, TrendingUp } from "lucide-react";

interface VitalsPageProps {
  patient: PatientData | null;
}

interface Vital {
  id: string;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  blood_sugar: number | null;
  temperature: number | null;
  created_at: string;
}

export function VitalsPage({ patient }: VitalsPageProps) {
  const { user } = useAuth();
  const [vitals, setVitals] = useState<Vital[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [bpSys, setBpSys] = useState("");
  const [bpDia, setBpDia] = useState("");
  const [sugar, setSugar] = useState("");
  const [temp, setTemp] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (patient) fetchVitals();
  }, [patient]);

  const fetchVitals = async () => {
    if (!patient) return;
    const { data } = await supabase
      .from("vitals")
      .select("*")
      .eq("patient_id", patient.id)
      .order("created_at", { ascending: false })
      .limit(10);
    setVitals((data as Vital[]) || []);
  };

  const saveVitals = async () => {
    if (!user || !patient) return;
    if (!bpSys && !bpDia && !sugar && !temp) {
      toast({ title: "Enter at least one reading", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("vitals").insert({
      patient_id: patient.id,
      user_id: user.id,
      bp_systolic: bpSys ? parseInt(bpSys) : null,
      bp_diastolic: bpDia ? parseInt(bpDia) : null,
      blood_sugar: sugar ? parseFloat(sugar) : null,
      temperature: temp ? parseFloat(temp) : null,
    });

    if (error) {
      toast({ title: "Error saving vitals", variant: "destructive" });
    } else {
      toast({ title: "Vitals recorded ✓" });
      setBpSys(""); setBpDia(""); setSugar(""); setTemp("");
      setShowForm(false);
      fetchVitals();
    }
    setSaving(false);
  };

  const latest = vitals[0];

  const getBPStatus = (sys: number | null, dia: number | null) => {
    if (!sys || !dia) return { label: "N/A", color: "text-muted-foreground" };
    if (sys >= 140 || dia >= 90) return { label: "High", color: "text-destructive" };
    if (sys >= 120 || dia >= 80) return { label: "Elevated", color: "text-maternal-amber" };
    return { label: "Normal", color: "text-accent" };
  };

  const bpStatus = getBPStatus(latest?.bp_systolic ?? null, latest?.bp_diastolic ?? null);

  return (
    <div className="max-w-md mx-auto px-4 pt-6 pb-24">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-maternal-coral-light flex items-center justify-center">
            <Activity className="h-4 w-4 text-primary" />
          </div>
          <h2 className="text-lg font-display font-bold text-foreground">My Vitals</h2>
        </div>
        <Button
          onClick={() => setShowForm(!showForm)}
          size="sm"
          className="rounded-full gradient-maternal text-primary-foreground text-xs h-8"
        >
          <Plus className="h-3.5 w-3.5 mr-1" /> Record
        </Button>
      </div>

      {/* Add Vitals Form */}
      {showForm && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="bg-card rounded-2xl p-4 border border-border mb-4 space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">BP Systolic (mmHg)</Label>
              <Input value={bpSys} onChange={e => setBpSys(e.target.value)} placeholder="120" type="number" className="mt-1 h-9" />
            </div>
            <div>
              <Label className="text-xs">BP Diastolic (mmHg)</Label>
              <Input value={bpDia} onChange={e => setBpDia(e.target.value)} placeholder="80" type="number" className="mt-1 h-9" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Blood Sugar (mg/dL)</Label>
              <Input value={sugar} onChange={e => setSugar(e.target.value)} placeholder="95" type="number" className="mt-1 h-9" />
            </div>
            <div>
              <Label className="text-xs">Temperature (°C)</Label>
              <Input value={temp} onChange={e => setTemp(e.target.value)} placeholder="36.6" type="number" step="0.1" className="mt-1 h-9" />
            </div>
          </div>
          <Button onClick={saveVitals} disabled={saving} className="w-full gradient-maternal text-primary-foreground rounded-xl">
            {saving ? "Saving..." : "Save Vitals"}
          </Button>
        </motion.div>
      )}

      {/* Current Vitals Summary */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-2xl p-4 border border-border">
          <Heart className="h-5 w-5 text-primary mb-2" />
          <p className="text-[10px] text-muted-foreground">Blood Pressure</p>
          <p className="text-xl font-bold text-foreground">
            {latest?.bp_systolic ?? "--"}/{latest?.bp_diastolic ?? "--"}
          </p>
          <p className={`text-[10px] font-medium ${bpStatus.color}`}>{bpStatus.label}</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="bg-card rounded-2xl p-4 border border-border">
          <Droplets className="h-5 w-5 text-maternal-amber mb-2" />
          <p className="text-[10px] text-muted-foreground">Blood Sugar</p>
          <p className="text-xl font-bold text-foreground">
            {latest?.blood_sugar ?? "--"} <span className="text-xs font-normal">mg/dL</span>
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-2xl p-4 border border-border col-span-2">
          <div className="flex items-center gap-2">
            <Thermometer className="h-5 w-5 text-accent" />
            <div>
              <p className="text-[10px] text-muted-foreground">Temperature</p>
              <p className="text-xl font-bold text-foreground">
                {latest?.temperature ?? "--"}°C
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* History */}
      {vitals.length > 1 && (
        <>
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold text-foreground">Recent History</h3>
          </div>
          <div className="space-y-2">
            {vitals.slice(1).map(v => (
              <div key={v.id} className="bg-card rounded-xl px-4 py-3 border border-border flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {new Date(v.created_at).toLocaleDateString([], { month: "short", day: "numeric" })}
                </span>
                <div className="flex gap-4 text-xs">
                  {v.bp_systolic && <span className="text-foreground">{v.bp_systolic}/{v.bp_diastolic} mmHg</span>}
                  {v.blood_sugar && <span className="text-foreground">{v.blood_sugar} mg/dL</span>}
                  {v.temperature && <span className="text-foreground">{v.temperature}°C</span>}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
