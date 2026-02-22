import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import {
  Stethoscope, LogOut, Clock, XCircle, Settings,
  Home, Users, AlertTriangle, BarChart3, MessageCircle,
  Bell, User, Moon, Sun, PhoneCall,
} from "lucide-react";
import { motion } from "framer-motion";
import { ClinicianChat } from "@/components/clinician/ClinicianChat";
import { ClinicianPriorityAlerts } from "@/components/clinician/ClinicianPriorityAlerts";
import { ClinicianOverview } from "@/components/clinician/ClinicianOverview";
import { ClinicianPatientList } from "@/components/clinician/ClinicianPatientList";
import { ClinicianRecentActivity } from "@/components/clinician/ClinicianRecentActivity";
import { ClinicianAnalytics } from "@/components/clinician/ClinicianAnalytics";
import { ClinicianQuickResources } from "@/components/clinician/ClinicianQuickResources";
import { ClinicianMessages } from "@/components/clinician/ClinicianMessages";
import { ClinicianPatientDetail } from "@/components/clinician/ClinicianPatientDetail";
import { ClinicianProfile } from "@/components/clinician/ClinicianProfile";
import { ClinicianHipaaRules } from "@/components/clinician/ClinicianHipaaRules";
import { ClinicianEscalations } from "@/components/clinician/ClinicianEscalations";
import { NotificationSettings } from "@/components/NotificationSettings";
import { useTheme } from "@/hooks/useTheme";

type Section = "home" | "patients" | "alerts" | "analytics" | "messages" | "settings" | "profile" | "patient-detail" | "hipaa";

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

export default function ClinicianDashboard() {
  const { user, signOut } = useAuth();
  const { isDark, toggle: toggleTheme } = useTheme("clinician");
  const [activeSection, setActiveSection] = useState<Section>("home");
  const [previousSection, setPreviousSection] = useState<Section>("home");
  const [patients, setPatients] = useState<AssignedPatient[]>([]);
  const [selectedPatientUserId, setSelectedPatientUserId] = useState<string | null>(null);
  const [selectedPatientName, setSelectedPatientName] = useState<string>("");
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [clinicianProfile, setClinicianProfile] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [recentMessages, setRecentMessages] = useState<any[]>([]);
  const [clinicianName, setClinicianName] = useState("");

  useEffect(() => {
    if (user) {
      fetchClinicianProfile();
      fetchAssignedPatients();
      fetchClinicianName();
    }
  }, [user]);

  const fetchClinicianName = async () => {
    if (!user) return;
    const { data } = await supabase.from("profiles").select("full_name").eq("user_id", user.id).maybeSingle();
    setClinicianName(data?.full_name || "Doctor");
  };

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

    const { data: msgs } = await supabase
      .from("chat_messages")
      .select("*")
      .eq("receiver_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5);

    if (msgs) {
      const senderIds = [...new Set(msgs.map(m => m.sender_id))];
      const { data: senderProfiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", senderIds);
      setRecentMessages(msgs.map(m => ({
        ...m,
        senderName: senderProfiles?.find(p => p.user_id === m.sender_id)?.full_name || "Patient",
      })));
    }

    const result: AssignedPatient[] = assignments.map(a => {
      const pat = patientsData.find(p => p.id === a.patient_id);
      const prof = profiles?.find(pr => pr.user_id === pat?.user_id);
      const latestCheckin = (checkinsRes.data || []).find(c => c.patient_id === a.patient_id);
      return { id: a.id, patient_id: a.patient_id, patient: pat as any, profile: prof ? { full_name: prof.full_name } : null, latestCheckin };
    });
    setPatients(result);
  };

  const highRiskPatients = useMemo(() =>
    patients.filter(p => p.patient?.risk_level === "high" || p.latestCheckin?.risk_level === "high"),
    [patients]
  );

  const mediumRiskCount = useMemo(() => patients.filter(p => p.patient?.risk_level === "medium").length, [patients]);
  const lowRiskCount = useMemo(() => patients.filter(p => p.patient?.risk_level === "low").length, [patients]);

  const alertData = useMemo(() => highRiskPatients.map(p => {
    const checkinTime = p.latestCheckin?.created_at
      ? `${Math.round((Date.now() - new Date(p.latestCheckin.created_at).getTime()) / 60000)} min ago`
      : "";
    return {
      id: p.id,
      name: p.profile?.full_name || "Patient",
      riskLevel: "high",
      symptoms: p.latestCheckin?.symptoms || [],
      wellbeingScore: p.latestCheckin?.wellbeing_score ?? 0,
      checkinTime,
      patientUserId: p.patient?.user_id,
      dueDate: p.patient?.due_date,
    };
  }), [highRiskPatients]);

  const patientListData = useMemo(() => patients.map(p => {
    const checkinAge = p.latestCheckin?.created_at ? formatTimeAgo(new Date(p.latestCheckin.created_at)) : "N/A";
    return {
      id: p.id,
      patientDbId: p.patient_id,
      name: p.profile?.full_name || "Patient",
      riskLevel: p.patient?.risk_level || "low",
      dueDate: p.patient?.due_date,
      wellbeingScore: p.latestCheckin?.wellbeing_score ?? null,
      symptoms: p.latestCheckin?.symptoms || [],
      lastCheckinAgo: checkinAge,
      patientUserId: p.patient?.user_id,
    };
  }), [patients]);

  const activityData = useMemo(() => {
    const items: any[] = [];
    patients.forEach(p => {
      if (p.latestCheckin) {
        const time = formatTimeAgo(new Date(p.latestCheckin.created_at));
        if (p.latestCheckin.risk_level === "high") {
          items.push({ icon: "alert" as const, title: "High risk alert triggered", description: `${p.profile?.full_name || "Patient"} reported severe symptoms`, time, date: new Date(p.latestCheckin.created_at) });
        } else {
          items.push({ icon: "checkin" as const, title: "Check-in completed", description: `${p.profile?.full_name || "Patient"} submitted health report`, time, date: new Date(p.latestCheckin.created_at) });
        }
      }
    });
    recentMessages.forEach(m => {
      items.push({ icon: "message" as const, title: "New message received", description: `${m.senderName} sent a message`, time: formatTimeAgo(new Date(m.created_at)), date: new Date(m.created_at) });
    });
    return items.sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 8);
  }, [patients, recentMessages]);

  const messagesData = useMemo(() =>
    recentMessages.map(m => ({
      senderName: m.senderName,
      content: m.content,
      time: formatTimeAgo(new Date(m.created_at)),
      senderId: m.sender_id,
    })),
    [recentMessages]
  );

  const openChat = (patientUserId: string, name: string) => {
    setPreviousSection(activeSection);
    setSelectedPatientUserId(patientUserId);
    setSelectedPatientName(name);
    setActiveSection("messages");
  };

  const openPatientDetail = (patientDbId: string, patientUserId: string, name: string) => {
    setPreviousSection(activeSection);
    setSelectedPatientId(patientDbId);
    setSelectedPatientUserId(patientUserId);
    setSelectedPatientName(name);
    setActiveSection("patient-detail");
  };

  // Loading state
  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-12 h-12 rounded-full gradient-maternal animate-pulse" />
      </div>
    );
  }

  // Pending approval
  if (!clinicianProfile || clinicianProfile.approval_status === "pending") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md text-center">
          <div className="w-20 h-20 rounded-full bg-[hsl(var(--maternal-amber-light))] flex items-center justify-center mx-auto mb-6">
            <Clock className="w-10 h-10 text-[hsl(var(--maternal-amber))]" />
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

  // Rejected
  if (clinicianProfile.approval_status === "rejected") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md text-center">
          <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-10 h-10 text-destructive" />
          </div>
          <h1 className="text-2xl font-display font-bold text-foreground mb-2">Application Not Approved</h1>
          <p className="text-muted-foreground mb-4">Unfortunately, your application was not approved at this time.</p>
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

  // Chat view - back goes to previous section
  if (activeSection === "messages" && selectedPatientUserId) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border px-4 py-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => {
                setSelectedPatientUserId(null);
                setActiveSection(previousSection === "messages" ? "patients" : previousSection);
              }}>← Back</Button>
              <h1 className="text-base font-display font-bold text-foreground truncate">Chat with {selectedPatientName}</h1>
            </div>
          </div>
        </header>
        <div className="max-w-3xl mx-auto h-[calc(100vh-73px)]">
          <ClinicianChat otherUserId={selectedPatientUserId} otherUserName={selectedPatientName} />
        </div>
      </div>
    );
  }

  // Patient detail view
  if (activeSection === "patient-detail" && selectedPatientId) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border px-4 py-3">
          <div className="max-w-3xl mx-auto flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl gradient-maternal flex items-center justify-center">
              <Stethoscope className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-foreground text-base">Patient Details</span>
          </div>
        </header>
        <div className="max-w-3xl mx-auto px-4 py-4">
          <ClinicianPatientDetail
            patientId={selectedPatientId}
            patientUserId={selectedPatientUserId || ""}
            patientName={selectedPatientName}
            onBack={() => {
              setSelectedPatientId(null);
              setActiveSection(previousSection === "patient-detail" ? "patients" : previousSection);
            }}
            onChat={openChat}
            onCall={(userId, name) => {
              toast({ title: "Call feature", description: `Initiating call with ${name}...` });
            }}
          />
        </div>
      </div>
    );
  }

  // HIPAA rules page
  if (activeSection === "hipaa") {
    return (
      <div className="min-h-screen bg-background pb-20">
        <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border px-4 py-3">
          <div className="max-w-3xl mx-auto flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl gradient-maternal flex items-center justify-center">
              <Stethoscope className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-foreground text-base">SafeMaternal</span>
          </div>
        </header>
        <div className="max-w-3xl mx-auto px-4 py-4">
          <ClinicianHipaaRules onBack={() => setActiveSection("profile")} />
        </div>
      </div>
    );
  }

  const today = new Date();
  const greeting = today.getHours() < 12 ? "Good Morning" : today.getHours() < 17 ? "Good Afternoon" : "Good Evening";

  const navItems = [
    { id: "home" as Section, icon: Home, label: "Home" },
    { id: "patients" as Section, icon: Users, label: "Patients" },
    { id: "alerts" as Section, icon: AlertTriangle, label: "Alerts" },
    { id: "profile" as Section, icon: User, label: "Profile" },
    { id: "settings" as Section, icon: Settings, label: "Settings" },
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl gradient-maternal flex items-center justify-center">
              <Stethoscope className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-foreground text-base">SafeMaternal</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center hover:bg-muted transition-colors"
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDark ? <Sun className="h-4 w-4 text-muted-foreground" /> : <Moon className="h-4 w-4 text-muted-foreground" />}
            </button>
            <button className="relative w-9 h-9 rounded-xl bg-secondary flex items-center justify-center hover:bg-muted transition-colors">
              <Bell className="h-4 w-4 text-muted-foreground" />
              {highRiskPatients.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground rounded-full text-[10px] font-bold flex items-center justify-center">
                  {highRiskPatients.length}
                </span>
              )}
            </button>
            <button onClick={signOut} className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center hover:bg-muted transition-colors">
              <LogOut className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-4 py-4">
        <motion.div key={activeSection} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>

          {activeSection === "home" && (
            <div className="space-y-6">
              <div className="gradient-maternal rounded-2xl p-5 text-white">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm opacity-80">{greeting}</p>
                    <h1 className="text-xl font-display font-bold mt-0.5">{clinicianName}</h1>
                    <p className="text-sm opacity-80 mt-1">
                      You have {patients.length} patient{patients.length !== 1 ? "s" : ""} requiring attention today
                    </p>
                  </div>
                  <div className="bg-white/20 rounded-xl px-3 py-2 text-center">
                    <p className="text-[10px] opacity-80">Today</p>
                    <p className="text-xs font-medium">{today.toLocaleDateString(undefined, { month: "short" })}</p>
                    <p className="text-xl font-bold">{today.getDate()}</p>
                  </div>
                </div>
              </div>
              <ClinicianPriorityAlerts alerts={alertData} onReview={(userId, name) => {
                const p = patients.find(pt => pt.patient?.user_id === userId);
                if (p) openPatientDetail(p.patient_id, userId, name);
                else openChat(userId, name);
              }} />
              <ClinicianOverview totalPatients={patients.length} highRisk={highRiskPatients.length} pendingReviews={highRiskPatients.length} />
              <ClinicianRecentActivity activities={activityData} />
              <ClinicianQuickResources />
              <ClinicianMessages messages={messagesData} onViewAll={() => setActiveSection("messages")} onReply={openChat} />
            </div>
          )}

          {activeSection === "patients" && (
            <ClinicianPatientList
              patients={patientListData}
              onChat={openChat}
              onViewDetails={(patientDbId, patientUserId, name) => openPatientDetail(patientDbId, patientUserId, name)}
            />
          )}

          {activeSection === "alerts" && (
            <div className="space-y-6">
              <h2 className="text-lg font-display font-bold text-foreground">Priority Alerts</h2>
              <ClinicianPriorityAlerts alerts={alertData} onReview={(userId, name) => {
                const p = patients.find(pt => pt.patient?.user_id === userId);
                if (p) openPatientDetail(p.patient_id, userId, name);
                else openChat(userId, name);
              }} />
              <ClinicianEscalations />
            </div>
          )}

          {activeSection === "messages" && !selectedPatientUserId && (
            <ClinicianMessages messages={messagesData} onViewAll={() => {}} onReply={openChat} />
          )}

          {activeSection === "profile" && (
            <ClinicianProfile onOpenHipaa={() => setActiveSection("hipaa")} />
          )}

          {activeSection === "settings" && (
            <div className="max-w-lg space-y-4">
              <h3 className="text-lg font-display font-bold text-foreground mb-4">Settings</h3>

              {/* Theme Toggle */}
              <div className="bg-card rounded-xl p-4 border border-border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {isDark ? <Moon className="h-5 w-5 text-primary" /> : <Sun className="h-5 w-5 text-muted-foreground" />}
                  <div>
                    <p className="text-sm font-medium text-foreground">Dark Mode</p>
                    <p className="text-xs text-muted-foreground">Toggle dark mode for clinician interface</p>
                  </div>
                </div>
                <Switch checked={isDark} onCheckedChange={toggleTheme} />
              </div>

              <h4 className="text-sm font-semibold text-foreground mt-4">Notification Settings</h4>
              <NotificationSettings role="clinician" />
            </div>
          )}
        </motion.div>
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-lg border-t border-border">
        <div className="max-w-3xl mx-auto flex items-center justify-around py-2">
          {navItems.map(({ id, icon: Icon, label }) => {
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                onClick={() => { setActiveSection(id); setSelectedPatientUserId(null); setSelectedPatientId(null); }}
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {id === "alerts" && highRiskPatients.length > 0 && (
                    <span className="absolute -top-1 -right-2 w-4 h-4 bg-destructive text-destructive-foreground rounded-full text-[8px] font-bold flex items-center justify-center">
                      {highRiskPatients.length}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function formatTimeAgo(date: Date): string {
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}
