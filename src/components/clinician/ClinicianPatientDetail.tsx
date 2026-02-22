import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Heart, Droplets, Thermometer, Activity, Calendar, Phone, User, MessageCircle, PhoneCall } from "lucide-react";

interface Props {
  patientId: string;
  patientUserId: string;
  patientName: string;
  onBack: () => void;
  onChat: (userId: string, name: string) => void;
  onCall?: (userId: string, name: string) => void;
}

export function ClinicianPatientDetail({ patientId, patientUserId, patientName, onBack, onChat, onCall }: Props) {
  const [patient, setPatient] = useState<any>(null);
  const [checkins, setCheckins] = useState<any[]>([]);
  const [vitals, setVitals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPatientData();
  }, [patientId]);

  const fetchPatientData = async () => {
    setLoading(true);
    const [patientRes, checkinsRes, vitalsRes] = await Promise.all([
      supabase.from("patients").select("*").eq("id", patientId).single(),
      supabase.from("health_checkins").select("*").eq("patient_id", patientId).order("created_at", { ascending: false }).limit(20),
      supabase.from("vitals").select("*").eq("patient_id", patientId).order("created_at", { ascending: false }).limit(10),
    ]);
    setPatient(patientRes.data);
    setCheckins(checkinsRes.data || []);
    setVitals(vitalsRes.data || []);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-10 h-10 rounded-full gradient-maternal animate-pulse" />
      </div>
    );
  }

  const riskColor = patient?.risk_level === "high" ? "text-destructive" : patient?.risk_level === "medium" ? "text-[hsl(var(--maternal-amber))]" : "text-accent";

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <h2 className="text-lg font-display font-bold text-foreground">{patientName}</h2>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2">
        <Button onClick={() => onChat(patientUserId, patientName)} className="flex-1 gradient-maternal text-primary-foreground rounded-xl">
          <MessageCircle className="h-4 w-4 mr-2" /> Chat
        </Button>
        {onCall && (
          <Button variant="outline" onClick={() => onCall(patientUserId, patientName)} className="flex-1 rounded-xl">
            <PhoneCall className="h-4 w-4 mr-2" /> Call
          </Button>
        )}
      </div>

      {/* Basic Info Card */}
      <div className="bg-card rounded-2xl border border-border p-4 space-y-3">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <User className="h-4 w-4 text-primary" /> Patient Information
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <InfoItem label="Risk Level" value={patient?.risk_level?.toUpperCase() || "—"} className={riskColor} />
          <InfoItem label="Blood Type" value={patient?.blood_type || "—"} />
          <InfoItem label="Due Date" value={patient?.due_date ? new Date(patient.due_date).toLocaleDateString() : "—"} />
          <InfoItem label="Last Period" value={patient?.last_period_date ? new Date(patient.last_period_date).toLocaleDateString() : "—"} />
        </div>
      </div>

      {/* Emergency Contact */}
      {(patient?.emergency_contact_name || patient?.emergency_contact_phone) && (
        <div className="bg-card rounded-2xl border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-2">
            <Phone className="h-4 w-4 text-destructive" /> Emergency Contact
          </h3>
          <p className="text-sm text-foreground">{patient.emergency_contact_name || "—"}</p>
          <p className="text-xs text-muted-foreground">{patient.emergency_contact_phone || "—"}</p>
        </div>
      )}

      {/* Recent Vitals */}
      <div className="bg-card rounded-2xl border border-border p-4">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-3">
          <Activity className="h-4 w-4 text-primary" /> Recent Vitals
        </h3>
        {vitals.length === 0 ? (
          <p className="text-xs text-muted-foreground">No vitals recorded yet</p>
        ) : (
          <div className="space-y-2">
            {vitals.slice(0, 5).map(v => (
              <div key={v.id} className="flex items-center justify-between bg-secondary rounded-xl p-3 text-xs">
                <span className="text-muted-foreground">{new Date(v.created_at).toLocaleDateString()}</span>
                <div className="flex gap-3">
                  {v.bp_systolic && <span className="flex items-center gap-1"><Heart className="h-3 w-3 text-destructive" /> {v.bp_systolic}/{v.bp_diastolic}</span>}
                  {v.temperature && <span className="flex items-center gap-1"><Thermometer className="h-3 w-3 text-[hsl(var(--maternal-amber))]" /> {v.temperature}°</span>}
                  {v.blood_sugar && <span className="flex items-center gap-1"><Droplets className="h-3 w-3 text-primary" /> {v.blood_sugar}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Check-in History */}
      <div className="bg-card rounded-2xl border border-border p-4">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-3">
          <Calendar className="h-4 w-4 text-accent" /> Check-in History
        </h3>
        {checkins.length === 0 ? (
          <p className="text-xs text-muted-foreground">No check-ins recorded yet</p>
        ) : (
          <div className="space-y-3">
            {checkins.map(c => (
              <div key={c.id} className="bg-secondary rounded-xl p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-muted-foreground">{new Date(c.created_at).toLocaleDateString()} · {new Date(c.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                    c.risk_level === "high" ? "bg-destructive/10 text-destructive" :
                    c.risk_level === "medium" ? "bg-[hsl(var(--maternal-amber))]/10 text-[hsl(var(--maternal-amber))]" :
                    "bg-accent/10 text-accent"
                  }`}>{c.risk_level || "low"}</span>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-foreground">Wellbeing: {c.wellbeing_score}/5</span>
                  <span className="text-xs text-muted-foreground">· Fetal movement: {c.fetal_movement || "normal"}</span>
                </div>
                {c.symptoms?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {c.symptoms.map((s: string, i: number) => (
                      <span key={i} className="px-2 py-0.5 bg-card rounded-lg text-[10px] text-muted-foreground border border-border">{s}</span>
                    ))}
                  </div>
                )}
                {c.notes && <p className="text-xs text-muted-foreground mt-1.5 italic">"{c.notes}"</p>}
                {c.ai_analysis && (
                  <div className="mt-2 bg-primary/5 rounded-lg p-2">
                    <p className="text-[10px] font-medium text-primary mb-0.5">AI Analysis:</p>
                    <p className="text-xs text-foreground">{c.ai_analysis}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function InfoItem({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="bg-secondary rounded-xl p-2.5">
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className={`text-sm font-semibold ${className || "text-foreground"}`}>{value}</p>
    </div>
  );
}
