import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import {
  AlertTriangle, ArrowUpRight, Check, Clock, Phone, Shield
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

interface Escalation {
  id: string;
  patient_id: string;
  clinician_id: string;
  risk_tier: number;
  reason: string;
  status: string;
  created_at: string;
  enrolling_doctor_notified_at: string | null;
  hospital_team_notified_at: string | null;
  resolved_at: string | null;
  resolution_notes: string | null;
}

interface Props {
  onViewPatient?: (patientId: string) => void;
}

export function ClinicianEscalations({ onViewPatient }: Props) {
  const { user } = useAuth();
  const [escalations, setEscalations] = useState<Escalation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState("");
  const [reason, setReason] = useState("");
  const [riskTier, setRiskTier] = useState(3);
  const [creating, setCreating] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolveNotes, setResolveNotes] = useState("");

  useEffect(() => {
    if (user) {
      fetchEscalations();
      fetchPatients();
    }
  }, [user]);

  // Realtime
  useEffect(() => {
    const channel = supabase
      .channel("escalations-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "escalations" }, () => {
        fetchEscalations();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchEscalations = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("escalations")
      .select("*")
      .eq("clinician_id", user.id)
      .order("created_at", { ascending: false });
    setEscalations((data as Escalation[]) || []);
    setLoading(false);
  };

  const fetchPatients = async () => {
    if (!user) return;
    const { data: assignments } = await supabase
      .from("clinician_assignments")
      .select("patient_id")
      .eq("clinician_id", user.id);
    if (!assignments?.length) return;
    const ids = assignments.map(a => a.patient_id);
    const { data: pts } = await supabase.from("patients").select("id, user_id").in("id", ids);
    if (!pts?.length) return;
    const userIds = pts.map(p => p.user_id);
    const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds);
    setPatients(pts.map(p => ({
      ...p,
      name: profiles?.find(pr => pr.user_id === p.user_id)?.full_name || "Patient",
    })));
  };

  const createEscalation = async () => {
    if (!user || !selectedPatient || !reason.trim()) return;
    setCreating(true);
    await supabase.from("escalations").insert({
      patient_id: selectedPatient,
      clinician_id: user.id,
      risk_tier: riskTier,
      reason: reason.trim(),
    });
    toast({ title: "Escalation created", description: `Tier ${riskTier} alert raised.` });
    setShowCreate(false);
    setReason("");
    setSelectedPatient("");
    setCreating(false);
    fetchEscalations();
  };

  const resolveEscalation = async () => {
    if (!resolvingId || !user) return;
    await supabase.from("escalations").update({
      status: "resolved",
      resolved_at: new Date().toISOString(),
      resolved_by: user.id,
      resolution_notes: resolveNotes || null,
    }).eq("id", resolvingId);
    toast({ title: "Escalation resolved" });
    setResolvingId(null);
    setResolveNotes("");
    fetchEscalations();
  };

  const notifyDoctor = async (id: string) => {
    await supabase.from("escalations").update({
      enrolling_doctor_notified_at: new Date().toISOString(),
    }).eq("id", id);
    toast({ title: "Enrolling doctor notified" });
    fetchEscalations();
  };

  const notifyHospital = async (id: string) => {
    await supabase.from("escalations").update({
      hospital_team_notified_at: new Date().toISOString(),
    }).eq("id", id);
    toast({ title: "Hospital emergency team notified" });
    fetchEscalations();
  };

  const open = escalations.filter(e => e.status === "open");
  const resolved = escalations.filter(e => e.status === "resolved");

  const tierColors: Record<number, { bg: string; text: string; label: string }> = {
    1: { bg: "bg-maternal-green-light", text: "text-accent", label: "Low" },
    2: { bg: "bg-maternal-amber-light", text: "text-maternal-amber", label: "Moderate" },
    3: { bg: "bg-destructive/8", text: "text-destructive", label: "High" },
    4: { bg: "bg-destructive/15", text: "text-destructive", label: "Critical" },
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-display font-bold text-foreground">Escalations</h2>
        <Button onClick={() => setShowCreate(true)} size="sm" className="gradient-maternal text-primary-foreground rounded-full h-8 px-4 text-xs">
          <ArrowUpRight className="h-3.5 w-3.5 mr-1" /> New
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><div className="w-8 h-8 rounded-full gradient-maternal animate-pulse" /></div>
      ) : (
        <>
          {open.length === 0 && resolved.length === 0 && (
            <div className="text-center py-12">
              <Shield className="h-10 w-10 text-accent mx-auto mb-3" />
              <p className="text-sm font-semibold text-foreground">No escalations</p>
              <p className="text-xs text-muted-foreground">All patients are stable</p>
            </div>
          )}

          {open.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-destructive uppercase tracking-wide mb-2">Open ({open.length})</p>
              <div className="space-y-3">
                {open.map(esc => {
                  const tier = tierColors[esc.risk_tier] || tierColors[3];
                  const patientName = patients.find(p => p.id === esc.patient_id)?.name || "Patient";
                  return (
                    <motion.div key={esc.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                      className={`bg-card rounded-2xl border border-border p-4 ${esc.risk_tier >= 3 ? "border-destructive/20" : ""}`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{patientName}</p>
                          <p className="text-[10px] text-muted-foreground">{new Date(esc.created_at).toLocaleString()}</p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${tier.bg} ${tier.text}`}>
                          Tier {esc.risk_tier} — {tier.label}
                        </span>
                      </div>
                      <p className="text-xs text-foreground mb-3">{esc.reason}</p>

                      {/* Escalation steps */}
                      <div className="space-y-1.5 mb-3">
                        <StepIndicator done={!!esc.enrolling_doctor_notified_at} label="Enrolling doctor notified" />
                        <StepIndicator done={!!esc.hospital_team_notified_at} label="Hospital team notified" />
                        <StepIndicator done={!!esc.resolved_at} label="Resolved" />
                      </div>

                      <div className="flex gap-2 flex-wrap">
                        {!esc.enrolling_doctor_notified_at && (
                          <Button size="sm" variant="outline" onClick={() => notifyDoctor(esc.id)} className="text-xs h-8 rounded-lg">
                            <Phone className="h-3 w-3 mr-1" /> Notify Doctor
                          </Button>
                        )}
                        {esc.enrolling_doctor_notified_at && !esc.hospital_team_notified_at && (
                          <Button size="sm" variant="destructive" onClick={() => notifyHospital(esc.id)} className="text-xs h-8 rounded-lg">
                            <AlertTriangle className="h-3 w-3 mr-1" /> Notify Hospital
                          </Button>
                        )}
                        <Button size="sm" onClick={() => setResolvingId(esc.id)} className="text-xs h-8 rounded-lg gradient-maternal text-primary-foreground">
                          <Check className="h-3 w-3 mr-1" /> Resolve
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          {resolved.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Resolved ({resolved.length})</p>
              <div className="space-y-2">
                {resolved.slice(0, 5).map(esc => (
                  <div key={esc.id} className="bg-card/60 rounded-xl border border-border p-3 opacity-60">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-foreground">{esc.reason.slice(0, 60)}</p>
                      <p className="text-[9px] text-muted-foreground">{new Date(esc.resolved_at!).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Create Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="sm:max-w-sm rounded-2xl">
          <DialogHeader><DialogTitle className="font-display">New Escalation</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <select value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)}
              className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="">Select patient</option>
              {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <div>
              <p className="text-xs font-medium text-foreground mb-1.5">Risk Tier</p>
              <div className="flex gap-2">
                {[1, 2, 3, 4].map(t => {
                  const tc = tierColors[t];
                  return (
                    <button key={t} onClick={() => setRiskTier(t)}
                      className={`flex-1 py-2 rounded-lg text-xs font-semibold border transition-all ${
                        riskTier === t ? `${tc.bg} ${tc.text} border-current` : "bg-card border-border text-muted-foreground"
                      }`}
                    >Tier {t}</button>
                  );
                })}
              </div>
            </div>
            <Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Reason for escalation..." rows={3} />
            <Button onClick={createEscalation} disabled={!selectedPatient || !reason.trim() || creating}
              className="w-full gradient-maternal text-primary-foreground rounded-xl"
            >{creating ? "Creating..." : "Create Escalation"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Resolve Dialog */}
      <Dialog open={!!resolvingId} onOpenChange={() => setResolvingId(null)}>
        <DialogContent className="sm:max-w-sm rounded-2xl">
          <DialogHeader><DialogTitle className="font-display">Resolve Escalation</DialogTitle></DialogHeader>
          <Textarea value={resolveNotes} onChange={e => setResolveNotes(e.target.value)} placeholder="Resolution notes (optional)" rows={3} />
          <Button onClick={resolveEscalation} className="w-full gradient-maternal text-primary-foreground rounded-xl">Resolve</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StepIndicator({ done, label }: { done: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`w-4 h-4 rounded-full flex items-center justify-center ${done ? "bg-accent" : "bg-muted"}`}>
        {done ? <Check className="h-2.5 w-2.5 text-accent-foreground" /> : <Clock className="h-2.5 w-2.5 text-muted-foreground" />}
      </div>
      <span className={`text-[11px] ${done ? "text-foreground" : "text-muted-foreground"}`}>{label}</span>
    </div>
  );
}
