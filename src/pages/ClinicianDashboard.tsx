import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import {
  Stethoscope, Users, AlertTriangle, MessageCircle, LogOut,
  Activity, Phone, Video, Clock, Star, XCircle, Sparkles, Settings,
} from "lucide-react";
import { motion } from "framer-motion";
import { ClinicianChat } from "@/components/clinician/ClinicianChat";
import { NotificationSettings } from "@/components/NotificationSettings";

interface AssignedPatient {
  id: string;
  patient_id: string;
  patient: {
    id: string;
    user_id: string;
    due_date: string | null;
    risk_level: string;
    blood_type: string | null;
  };
  profile: { full_name: string } | null;
  latestCheckin?: any;
}

interface AIUsageSummary {
  patientName: string;
  patientUserId: string;
  questions: { question: string; answer: string | null; created_at: string }[];
}

export default function ClinicianDashboard() {
  const { user, signOut } = useAuth();
  const [activeSection, setActiveSection] = useState<"patients" | "alerts" | "chat" | "ai-summary" | "settings">("patients");
  const [patients, setPatients] = useState<AssignedPatient[]>([]);
  const [selectedPatientUserId, setSelectedPatientUserId] = useState<string | null>(null);
  const [selectedPatientName, setSelectedPatientName] = useState<string>("");
  const [clinicianProfile, setClinicianProfile] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [aiSummaries, setAiSummaries] = useState<AIUsageSummary[]>([]);

  useEffect(() => {
    if (user) {
      fetchClinicianProfile();
      fetchAssignedPatients();
    }
  }, [user]);

  const fetchClinicianProfile = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("clinician_profiles")
      .select("*")
      .eq("user_id", user.id)
      .single();
    setClinicianProfile(data);
    setProfileLoading(false);
  };

  const fetchAssignedPatients = async () => {
    if (!user) return;
    const { data: assignments } = await supabase
      .from("clinician_assignments")
      .select("id, patient_id")
      .eq("clinician_id", user.id);

    if (!assignments?.length) { setPatients([]); return; }

    const patientIds = assignments.map(a => a.patient_id);
    const [patientsRes, checkinsRes] = await Promise.all([
      supabase.from("patients").select("*").in("id", patientIds),
      supabase.from("health_checkins").select("*").in("patient_id", patientIds).order("created_at", { ascending: false }),
    ]);

    const patientsData = patientsRes.data || [];
    const userIds = patientsData.map(p => p.user_id);
    const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds);

    const result: AssignedPatient[] = assignments.map(a => {
      const pat = patientsData.find(p => p.id === a.patient_id);
      const prof = profiles?.find(pr => pr.user_id === pat?.user_id);
      const latestCheckin = (checkinsRes.data || []).find(c => c.patient_id === a.patient_id);
      return { id: a.id, patient_id: a.patient_id, patient: pat as any, profile: prof ? { full_name: prof.full_name } : null, latestCheckin };
    });
    setPatients(result);
  };

  const fetchAISummaries = async () => {
    if (!user || patients.length === 0) return;
    const userIds = patients.map(p => p.patient?.user_id).filter(Boolean);
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const { data } = await supabase
      .from("ai_question_usage")
      .select("user_id, question, answer, created_at")
      .in("user_id", userIds)
      .gte("created_at", oneWeekAgo)
      .order("created_at", { ascending: false })
      .limit(100);

    if (data) {
      const grouped: Record<string, AIUsageSummary> = {};
      for (const row of data) {
        if (!grouped[row.user_id]) {
          const pat = patients.find(p => p.patient?.user_id === row.user_id);
          grouped[row.user_id] = {
            patientName: pat?.profile?.full_name || "Patient",
            patientUserId: row.user_id,
            questions: [],
          };
        }
        grouped[row.user_id].questions.push({
          question: row.question,
          answer: row.answer,
          created_at: row.created_at,
        });
      }
      setAiSummaries(Object.values(grouped));
    }
  };

  useEffect(() => {
    if (activeSection === "ai-summary" && patients.length > 0) {
      fetchAISummaries();
    }
  }, [activeSection, patients]);

  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-12 h-12 rounded-full gradient-maternal animate-pulse" />
      </div>
    );
  }

  if (!clinicianProfile || clinicianProfile.approval_status === "pending") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md text-center">
          <div className="w-20 h-20 rounded-full bg-maternal-amber-light flex items-center justify-center mx-auto mb-6">
            <Clock className="w-10 h-10 text-maternal-amber" />
          </div>
          <h1 className="text-2xl font-display font-bold text-foreground mb-2">Application Under Review</h1>
          <p className="text-muted-foreground mb-4">
            Your clinician/midwife application is being reviewed. You'll be notified via email within <strong>24 hours</strong>.
          </p>
          <div className="bg-card rounded-xl p-4 border border-border text-left space-y-2 mb-6">
            <p className="text-xs text-muted-foreground"><strong>License:</strong> {clinicianProfile?.license_number}</p>
            <p className="text-xs text-muted-foreground"><strong>Specialization:</strong> {clinicianProfile?.specialization}</p>
            <p className="text-xs text-muted-foreground"><strong>Submitted:</strong> {clinicianProfile ? new Date(clinicianProfile.created_at).toLocaleDateString() : "—"}</p>
          </div>
          <Button variant="outline" onClick={signOut}>
            <LogOut className="h-4 w-4 mr-2" /> Sign Out
          </Button>
        </motion.div>
      </div>
    );
  }

  if (clinicianProfile.approval_status === "rejected") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md text-center">
          <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-10 h-10 text-destructive" />
          </div>
          <h1 className="text-2xl font-display font-bold text-foreground mb-2">Application Not Approved</h1>
          <p className="text-muted-foreground mb-4">
            Unfortunately, your application was not approved at this time.
          </p>
          {clinicianProfile.rejection_reason && (
            <div className="bg-destructive/5 rounded-xl p-4 border border-destructive/20 mb-6 text-left">
              <p className="text-sm font-medium text-destructive">Reason:</p>
              <p className="text-sm text-foreground mt-1">{clinicianProfile.rejection_reason}</p>
            </div>
          )}
          <Button variant="outline" onClick={signOut}>
            <LogOut className="h-4 w-4 mr-2" /> Sign Out
          </Button>
        </motion.div>
      </div>
    );
  }

  const highRiskPatients = patients.filter(p => p.patient?.risk_level === "high" || p.latestCheckin?.risk_level === "high");

  const openChat = (patientUserId: string, name: string) => {
    setSelectedPatientUserId(patientUserId);
    setSelectedPatientName(name);
    setActiveSection("chat");
  };

  if (activeSection === "chat" && selectedPatientUserId) {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-card border-b border-border px-4 sm:px-6 py-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => setActiveSection("patients")}>← Back</Button>
              <h1 className="text-base sm:text-lg font-display font-bold text-foreground truncate">Chat with {selectedPatientName}</h1>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => toast({ title: "Voice call feature coming soon!" })}><Phone className="h-4 w-4" /></Button>
              <Button size="sm" variant="outline" onClick={() => toast({ title: "Video call feature coming soon!" })}><Video className="h-4 w-4" /></Button>
            </div>
          </div>
        </header>
        <div className="max-w-3xl mx-auto h-[calc(100vh-73px)]">
          <ClinicianChat otherUserId={selectedPatientUserId} otherUserName={selectedPatientName} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border px-4 sm:px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-maternal-green flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-display font-bold text-foreground">Clinician/Midwife Portal</h1>
              <div className="flex items-center gap-2">
                <p className="text-xs text-muted-foreground">{patients.length} patients</p>
                <span className="flex items-center gap-0.5 text-xs text-maternal-amber">
                  <Star className="h-3 w-3 fill-current" /> {Number(clinicianProfile.rating_score).toFixed(1)}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setActiveSection("settings")} className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center hover:bg-muted transition-colors" aria-label="Settings">
              <Settings className="h-4.5 w-4.5 text-muted-foreground" />
            </button>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-2" /> <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-4 sm:p-6">
        {/* Nav */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {([
            { id: "patients" as const, icon: Users, label: "My Patients" },
            { id: "alerts" as const, icon: AlertTriangle, label: `Alerts (${highRiskPatients.length})` },
            { id: "ai-summary" as const, icon: Sparkles, label: "AI Asks" },
            { id: "settings" as const, icon: Settings, label: "Settings" },
          ]).map(({ id, icon: Icon, label }) => (
            <button key={id} onClick={() => setActiveSection(id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                activeSection === id ? "gradient-maternal-green text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-muted"
              }`}>
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        {activeSection === "patients" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {patients.length === 0 ? (
              <div className="bg-card rounded-xl p-12 border border-border text-center">
                <Users className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No patients assigned yet</p>
                <p className="text-xs text-muted-foreground mt-1">Patients will appear here once assigned by the operator</p>
              </div>
            ) : (
              <div className="space-y-3">
                {patients.map(p => {
                  const riskColor = p.patient?.risk_level === "high"
                    ? "bg-destructive/10 text-destructive"
                    : p.patient?.risk_level === "medium"
                    ? "bg-maternal-amber-light text-maternal-amber"
                    : "bg-maternal-green-light text-accent";
                  return (
                    <div key={p.id} className="bg-card rounded-xl p-4 border border-border">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-maternal-coral-light flex items-center justify-center">
                            <Users className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{p.profile?.full_name || "Patient"}</p>
                            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${riskColor}`}>{p.patient?.risk_level} risk</span>
                              {p.patient?.due_date && <span className="text-[10px] text-muted-foreground">Due: {new Date(p.patient.due_date).toLocaleDateString()}</span>}
                            </div>
                          </div>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => openChat(p.patient?.user_id, p.profile?.full_name || "Patient")} className="h-8">
                          <MessageCircle className="h-3.5 w-3.5 mr-1" /> Chat
                        </Button>
                      </div>
                      {p.latestCheckin && (
                        <div className="mt-3 pt-3 border-t border-border flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                          <span>Wellbeing: {p.latestCheckin.wellbeing_score}/5</span>
                          <span>Movement: {p.latestCheckin.fetal_movement}</span>
                          <span>{new Date(p.latestCheckin.created_at).toLocaleDateString()}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {activeSection === "alerts" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3 className="text-lg font-semibold text-foreground mb-4">High Risk Alerts</h3>
            {highRiskPatients.length === 0 ? (
              <div className="bg-maternal-green-light rounded-xl p-8 border border-accent/20 text-center">
                <Activity className="h-8 w-8 text-accent mx-auto mb-2" />
                <p className="text-accent font-medium">All patients are stable</p>
              </div>
            ) : (
              <div className="space-y-3">
                {highRiskPatients.map(p => (
                  <div key={p.id} className="bg-destructive/5 rounded-xl p-4 border border-destructive/20">
                    <div className="flex items-center gap-3 mb-2">
                      <AlertTriangle className="h-5 w-5 text-destructive" />
                      <p className="font-semibold text-foreground">{p.profile?.full_name || "Patient"}</p>
                    </div>
                    {p.latestCheckin && (
                      <div className="space-y-1 text-sm">
                        <p className="text-muted-foreground"><strong>Symptoms:</strong> {p.latestCheckin.symptoms?.join(", ") || "None"}</p>
                        <p className="text-muted-foreground"><strong>AI Analysis:</strong> {p.latestCheckin.ai_analysis || "Pending"}</p>
                      </div>
                    )}
                    <Button size="sm" onClick={() => openChat(p.patient?.user_id, p.profile?.full_name || "Patient")} className="mt-3 gradient-maternal text-primary-foreground">
                      <MessageCircle className="h-3.5 w-3.5 mr-1" /> Message Patient
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* AI Summary - Shows patient AI questions from past week */}
        {activeSection === "ai-summary" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3 className="text-lg font-semibold text-foreground mb-2">Patient AI Questions (Past 7 Days)</h3>
            <p className="text-xs text-muted-foreground mb-4">Summary of questions your patients asked the AI assistant</p>
            {aiSummaries.length === 0 ? (
              <div className="bg-card rounded-xl p-12 border border-border text-center">
                <Sparkles className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                <p className="text-muted-foreground">No AI questions from patients this week</p>
              </div>
            ) : (
              <div className="space-y-4">
                {aiSummaries.map(summary => (
                  <div key={summary.patientUserId} className="bg-card rounded-xl border border-border overflow-hidden">
                    <div className="px-4 py-3 bg-secondary/50 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-primary" />
                        <span className="font-medium text-sm text-foreground">{summary.patientName}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground">{summary.questions.length} question(s)</span>
                    </div>
                    <div className="divide-y divide-border">
                      {summary.questions.slice(0, 5).map((q, i) => (
                        <div key={i} className="px-4 py-3">
                          <p className="text-sm font-medium text-foreground mb-1">Q: {q.question}</p>
                          {q.answer && (
                            <p className="text-xs text-muted-foreground line-clamp-2">A: {q.answer}</p>
                          )}
                          <p className="text-[10px] text-muted-foreground mt-1">
                            {new Date(q.created_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      ))}
                    </div>
                    {summary.questions.length > 5 && (
                      <div className="px-4 py-2 text-center">
                        <span className="text-xs text-primary">+{summary.questions.length - 5} more questions</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeSection === "settings" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-lg">
            <h3 className="text-lg font-semibold text-foreground mb-4">Notification Settings</h3>
            <NotificationSettings role="clinician" />
          </motion.div>
        )}
      </div>
    </div>
  );
}
