import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import {
  Shield, Building2, Users, LogOut,
  CheckCircle, XCircle, Clock, BarChart3, Stethoscope, Star,
  ChevronDown, ChevronUp, Phone, Mail, UserPlus, MessageCircle,
  Mic, Video, Eye, ChevronRight, AlertTriangle, Activity,
  Heart, Baby, Search, BookOpen, Plus, Pencil, Trash2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { NotificationSettings } from "@/components/NotificationSettings";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Section = "overview" | "hospitals" | "clinicians" | "patients" | "assign" | "recordings" | "community" | "users" | "education" | "settings";

export default function OperatorDashboard() {
  const { signOut } = useAuth();
  const [activeSection, setActiveSection] = useState<Section>("overview");
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [clinicians, setClinicians] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [recordings, setRecordings] = useState<any[]>([]);
  const [communityMessages, setCommunityMessages] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalHospitals: 0, pendingHospitals: 0, totalPatients: 0, totalClinicians: 0, pendingClinicians: 0 });
  const [expandedHospital, setExpandedHospital] = useState<string | null>(null);
  const [expandedClinician, setExpandedClinician] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [patientCheckins, setPatientCheckins] = useState<any[]>([]);
  const [patientVitals, setPatientVitals] = useState<any[]>([]);
  const [patientRecordings, setPatientRecordings] = useState<any[]>([]);
  const [patientChatMessages, setPatientChatMessages] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [educationArticles, setEducationArticles] = useState<any[]>([]);
  const [editingArticle, setEditingArticle] = useState<any>(null);
  const [articleForm, setArticleForm] = useState({ title: "", content: "", summary: "", pregnancy_week: "", category: "general", external_link: "", published: false });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    const [hospitalsRes, patientsRes, rolesRes, profilesRes, clinicianProfilesRes, assignmentsRes, recordingsRes, communityRes] = await Promise.all([
      supabase.from("hospitals").select("*").order("created_at", { ascending: false }),
      supabase.from("patients").select("*", { count: "exact" }),
      supabase.from("user_roles").select("*"),
      supabase.from("profiles").select("*"),
      supabase.from("clinician_profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("clinician_assignments").select("*"),
      supabase.from("call_recordings").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("community_messages").select("*").order("created_at", { ascending: false }).limit(200),
    ]);

    const allHospitals = hospitalsRes.data || [];
    const allRoles = rolesRes.data || [];
    const allProfiles = profilesRes.data || [];
    const allClinicians = clinicianProfilesRes.data || [];
    const allPatients = patientsRes.data || [];
    const allAssignments = assignmentsRes.data || [];
    const allRecordings = recordingsRes.data || [];
    const allCommunity = communityRes.data || [];

    setHospitals(allHospitals);
    setPatients(allPatients);
    setProfiles(allProfiles);
    setAssignments(allAssignments);
    setRecordings(allRecordings);
    setCommunityMessages(allCommunity);

    const enrichedClinicians = allClinicians.map((c: any) => ({
      ...c,
      profile: allProfiles.find((p: any) => p.user_id === c.user_id),
    }));
    setClinicians(enrichedClinicians);

    const userList = allProfiles.map((p: any) => ({
      ...p,
      roles: allRoles.filter((r: any) => r.user_id === p.user_id).map((r: any) => r.role),
    }));
    setUsers(userList);

    setStats({
      totalHospitals: allHospitals.filter((h: any) => h.approval_status === "approved").length,
      pendingHospitals: allHospitals.filter((h: any) => h.approval_status === "pending").length,
      totalPatients: patientsRes.count || 0,
      totalClinicians: allClinicians.filter((c: any) => c.approval_status === "approved").length,
      pendingClinicians: allClinicians.filter((c: any) => c.approval_status === "pending").length,
    });

    // Fetch education articles
    const { data: articlesData } = await supabase.from("education_articles").select("*").order("pregnancy_week", { ascending: true });
    setEducationArticles(articlesData || []);
  };

  const getProfileName = (userId: string) => {
    const p = profiles.find((pr: any) => pr.user_id === userId);
    return p?.full_name || "Unknown";
  };

  const getPatientProfile = (patientId: string) => {
    const pt = patients.find((p: any) => p.id === patientId);
    if (!pt) return null;
    const profile = profiles.find((pr: any) => pr.user_id === pt.user_id);
    return { ...pt, profile };
  };

  const handleHospitalApproval = async (hospitalId: string, approve: boolean) => {
    if (!approve && !rejectionReason.trim()) {
      toast({ title: "Please provide a rejection reason", variant: "destructive" });
      return;
    }
    await supabase.from("hospitals").update({
      approval_status: approve ? "approved" : "rejected",
      approved_at: new Date().toISOString(),
      rejection_reason: approve ? null : rejectionReason,
    } as any).eq("id", hospitalId);
    toast({ title: approve ? "Hospital approved" : "Hospital rejected" });
    setRejectionReason("");
    setExpandedHospital(null);
    fetchData();
  };

  const handleClinicianApproval = async (clinicianId: string, userId: string, approve: boolean) => {
    if (!approve && !rejectionReason.trim()) {
      toast({ title: "Please provide a rejection reason", variant: "destructive" });
      return;
    }
    await supabase.from("clinician_profiles").update({
      approval_status: approve ? "approved" : "rejected",
      approved_at: approve ? new Date().toISOString() : null,
      rejection_reason: approve ? null : rejectionReason,
    } as any).eq("id", clinicianId);
    toast({ title: approve ? "Clinician approved" : "Clinician rejected" });
    setRejectionReason("");
    setExpandedClinician(null);
    fetchData();
  };

  const openPatientDetail = async (patientId: string) => {
    const pt = getPatientProfile(patientId);
    setSelectedPatient(pt);

    const [checkinsRes, vitalsRes, recsRes, chatRes] = await Promise.all([
      supabase.from("health_checkins").select("*").eq("patient_id", patientId).order("created_at", { ascending: false }).limit(20),
      supabase.from("vitals").select("*").eq("patient_id", patientId).order("created_at", { ascending: false }).limit(20),
      supabase.from("call_recordings").select("*").eq("patient_id", patientId).order("created_at", { ascending: false }),
      supabase.from("chat_messages").select("*").or(`sender_id.eq.${pt?.user_id},receiver_id.eq.${pt?.user_id}`).order("created_at", { ascending: false }).limit(50),
    ]);
    setPatientCheckins(checkinsRes.data || []);
    setPatientVitals(vitalsRes.data || []);
    setPatientRecordings(recsRes.data || []);
    setPatientChatMessages(chatRes.data || []);
  };

  const handleAssignClinician = async (patientId: string, clinicianUserId: string) => {
    const currentUser = (await supabase.auth.getUser()).data.user;
    const { error } = await supabase.from("clinician_assignments").insert({
      clinician_id: clinicianUserId,
      patient_id: patientId,
      assigned_by: currentUser?.id,
    });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Clinician assigned successfully" });
      fetchData();
    }
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: "bg-maternal-amber-light text-maternal-amber",
      approved: "bg-maternal-green-light text-accent",
      rejected: "bg-destructive/10 text-destructive",
    };
    return styles[status] || styles.pending;
  };

  const approvedClinicians = clinicians.filter((c: any) => c.approval_status === "approved");

  // Unassigned patients
  const assignedPatientIds = new Set(assignments.map((a: any) => a.patient_id));
  const unassignedPatients = patients.filter((p: any) => !assignedPatientIds.has(p.id));

  const navItems: { id: Section; icon: any; label: string }[] = [
    { id: "overview", icon: BarChart3, label: "Overview" },
    { id: "hospitals", icon: Building2, label: `Hospitals${stats.pendingHospitals ? ` (${stats.pendingHospitals})` : ""}` },
    { id: "clinicians", icon: Stethoscope, label: `Clinicians${stats.pendingClinicians ? ` (${stats.pendingClinicians})` : ""}` },
    { id: "patients", icon: Users, label: "Patients" },
    { id: "assign", icon: UserPlus, label: `Assign${unassignedPatients.length ? ` (${unassignedPatients.length})` : ""}` },
    { id: "recordings", icon: Mic, label: "Call Recordings" },
    { id: "community", icon: MessageCircle, label: "Community" },
    { id: "users", icon: Users, label: "Users" },
    { id: "education", icon: BookOpen, label: "Education" },
    { id: "settings", icon: Shield, label: "Settings" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-maternal-purple flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-display font-bold text-foreground">SafeMaternal Operator</h1>
              <p className="text-xs text-muted-foreground">Platform Super-Admin</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setActiveSection("settings")} className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center hover:bg-muted transition-colors" aria-label="Settings">
              <Shield className="h-4.5 w-4.5 text-muted-foreground" />
            </button>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-2" /> Sign Out
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6">
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {navItems.map(({ id, icon: Icon, label }) => (
            <button key={id} onClick={() => setActiveSection(id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                activeSection === id ? "bg-maternal-purple text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-muted"
              }`}>
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {activeSection === "overview" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
              <StatCard label="Active Hospitals" value={stats.totalHospitals} icon={Building2} color="text-accent" />
              <StatCard label="Pending Hospitals" value={stats.pendingHospitals} icon={Clock} color="text-maternal-amber" />
              <StatCard label="Approved Clinicians" value={stats.totalClinicians} icon={Stethoscope} color="text-maternal-purple" />
              <StatCard label="Pending Clinicians" value={stats.pendingClinicians} icon={Clock} color="text-maternal-amber" />
              <StatCard label="Total Patients" value={stats.totalPatients} icon={Users} color="text-primary" />
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3">Pending Hospital Approvals</h3>
                {hospitals.filter((h: any) => h.approval_status === "pending").length === 0 ? (
                  <div className="bg-card rounded-xl p-6 border border-border text-center">
                    <CheckCircle className="h-6 w-6 text-accent mx-auto mb-1" />
                    <p className="text-muted-foreground text-xs">All clear</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {hospitals.filter((h: any) => h.approval_status === "pending").slice(0, 3).map((h: any) => (
                      <div key={h.id} className="bg-card rounded-xl p-3 border border-border flex items-center justify-between">
                        <div>
                          <p className="font-medium text-foreground text-sm">{h.name}</p>
                          <p className="text-[10px] text-muted-foreground">{h.address || "No address"}</p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => setActiveSection("hospitals")} className="h-7 text-xs">Review</Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3">Unassigned Patients</h3>
                {unassignedPatients.length === 0 ? (
                  <div className="bg-card rounded-xl p-6 border border-border text-center">
                    <CheckCircle className="h-6 w-6 text-accent mx-auto mb-1" />
                    <p className="text-muted-foreground text-xs">All patients assigned</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {unassignedPatients.slice(0, 3).map((p: any) => {
                      const profile = profiles.find((pr: any) => pr.user_id === p.user_id);
                      return (
                        <div key={p.id} className="bg-card rounded-xl p-3 border border-border flex items-center justify-between">
                          <div>
                            <p className="font-medium text-foreground text-sm">{profile?.full_name || "Patient"}</p>
                            <p className="text-[10px] text-muted-foreground">{p.risk_level} risk · {p.due_date ? `Due ${new Date(p.due_date).toLocaleDateString()}` : "No due date"}</p>
                          </div>
                          <Button size="sm" variant="outline" onClick={() => setActiveSection("assign")} className="h-7 text-xs">Assign</Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* HOSPITALS */}
        {activeSection === "hospitals" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3 className="text-lg font-semibold text-foreground mb-4">All Hospitals</h3>
            <div className="space-y-3">
              {hospitals.map((h: any) => {
                const hospitalPatients = patients.filter((p: any) => p.hospital_id === h.id);
                return (
                  <div key={h.id} className="bg-card rounded-xl border border-border overflow-hidden">
                    <button
                      onClick={() => setExpandedHospital(expandedHospital === h.id ? null : h.id)}
                      className="w-full p-4 flex items-center justify-between text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-maternal-amber-light flex items-center justify-center">
                          <Building2 className="w-5 h-5 text-maternal-amber" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{h.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${statusBadge(h.approval_status)}`}>
                              {h.approval_status}
                            </span>
                            <span className="text-[10px] text-muted-foreground">{hospitalPatients.length} patients</span>
                          </div>
                        </div>
                      </div>
                      {expandedHospital === h.id ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                    </button>
                    <AnimatePresence>
                      {expandedHospital === h.id && (
                        <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                          <div className="px-4 pb-4 space-y-3 border-t border-border pt-3">
                            <div className="grid grid-cols-2 gap-3 text-sm">
                              <div><span className="text-muted-foreground text-xs">Address:</span><p className="font-medium text-foreground">{h.address || "—"}</p></div>
                              <div><span className="text-muted-foreground text-xs">Phone:</span><p className="font-medium text-foreground">{h.phone || "—"}</p></div>
                              <div><span className="text-muted-foreground text-xs">Email:</span><p className="font-medium text-foreground">{h.email || "—"}</p></div>
                              <div><span className="text-muted-foreground text-xs">Registration:</span><p className="font-medium text-foreground">{h.registration_number || "—"}</p></div>
                            </div>

                            {/* Patients under this hospital */}
                            {hospitalPatients.length > 0 && (
                              <div>
                                <p className="text-xs font-semibold text-foreground mb-2">Patients ({hospitalPatients.length})</p>
                                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                                  {hospitalPatients.map((pt: any) => {
                                    const prof = profiles.find((pr: any) => pr.user_id === pt.user_id);
                                    return (
                                      <button key={pt.id} onClick={() => openPatientDetail(pt.id)}
                                        className="w-full flex items-center justify-between bg-secondary rounded-lg p-2.5 text-left hover:bg-muted transition-colors">
                                        <div>
                                          <p className="text-sm font-medium text-foreground">{prof?.full_name || "Patient"}</p>
                                          <p className="text-[10px] text-muted-foreground">{pt.risk_level} risk · {pt.due_date ? `Due ${new Date(pt.due_date).toLocaleDateString()}` : ""}</p>
                                        </div>
                                        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {h.approval_status === "pending" && (
                              <div className="flex flex-col gap-2 pt-2">
                                <Textarea placeholder="Rejection reason (required if rejecting)..." value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} rows={2} />
                                <div className="flex gap-2">
                                  <Button size="sm" onClick={() => handleHospitalApproval(h.id, true)} className="gradient-maternal-green text-primary-foreground">
                                    <CheckCircle className="h-4 w-4 mr-1" /> Approve
                                  </Button>
                                  <Button size="sm" variant="outline" onClick={() => handleHospitalApproval(h.id, false)} className="border-destructive text-destructive">
                                    <XCircle className="h-4 w-4 mr-1" /> Reject
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* CLINICIANS with patient drill-down */}
        {activeSection === "clinicians" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3 className="text-lg font-semibold text-foreground mb-4">All Clinicians/Midwives</h3>
            {clinicians.length === 0 ? (
              <div className="bg-card rounded-xl p-12 border border-border text-center">
                <Stethoscope className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No clinician/midwife applications yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {clinicians.map((c: any) => {
                  const assignedPts = assignments.filter((a: any) => a.clinician_id === c.user_id);
                  return (
                    <div key={c.id} className="bg-card rounded-xl border border-border overflow-hidden">
                      <button
                        onClick={() => setExpandedClinician(expandedClinician === c.id ? null : c.id)}
                        className="w-full p-4 flex items-center justify-between text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-maternal-green-light flex items-center justify-center">
                            <Stethoscope className="w-5 h-5 text-accent" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{c.profile?.full_name || "Clinician"}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${statusBadge(c.approval_status)}`}>
                                {c.approval_status}
                              </span>
                              <span className="text-[10px] text-muted-foreground">{c.specialization}</span>
                              <span className="text-[10px] text-muted-foreground">{assignedPts.length} patients</span>
                              {c.approval_status === "approved" && (
                                <span className="flex items-center gap-0.5 text-[10px] text-maternal-amber">
                                  <Star className="h-3 w-3 fill-current" /> {Number(c.rating_score).toFixed(1)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        {expandedClinician === c.id ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                      </button>
                      <AnimatePresence>
                        {expandedClinician === c.id && (
                          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                            <div className="px-4 pb-4 space-y-3 border-t border-border pt-3">
                              <div className="grid grid-cols-2 gap-3 text-sm">
                                <div><span className="text-muted-foreground text-xs">License:</span><p className="font-medium text-foreground">{c.license_number}</p></div>
                                <div><span className="text-muted-foreground text-xs">Experience:</span><p className="font-medium text-foreground">{c.years_experience} years</p></div>
                                <div><span className="text-muted-foreground text-xs">HIPAA Cert:</span><p className="font-medium text-foreground">{c.hipaa_certification || "—"}</p></div>
                                <div><span className="text-muted-foreground text-xs">Affiliation:</span><p className="font-medium text-foreground">{c.hospital_affiliation || "—"}</p></div>
                              </div>

                              {c.approval_status === "approved" && (
                                <div className="bg-maternal-green-light rounded-lg p-3">
                                  <p className="text-xs font-semibold text-accent mb-1">Performance</p>
                                  <div className="grid grid-cols-4 gap-2 text-center">
                                    <div><p className="text-lg font-bold text-foreground">{Number(c.rating_score).toFixed(1)}</p><p className="text-[10px] text-muted-foreground">Rating</p></div>
                                    <div><p className="text-lg font-bold text-foreground">{c.total_conversations}</p><p className="text-[10px] text-muted-foreground">Total</p></div>
                                    <div><p className="text-lg font-bold text-foreground">{c.successful_conversations}</p><p className="text-[10px] text-muted-foreground">Successful</p></div>
                                    <div><p className="text-lg font-bold text-foreground">{Number(c.avg_response_time_minutes).toFixed(0)}m</p><p className="text-[10px] text-muted-foreground">Avg Response</p></div>
                                  </div>
                                </div>
                              )}

                              {/* Assigned patients list */}
                              {assignedPts.length > 0 && (
                                <div>
                                  <p className="text-xs font-semibold text-foreground mb-2">Assigned Patients ({assignedPts.length})</p>
                                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                                    {assignedPts.map((a: any) => {
                                      const ptProf = getPatientProfile(a.patient_id);
                                      return (
                                        <button key={a.id} onClick={() => openPatientDetail(a.patient_id)}
                                          className="w-full flex items-center justify-between bg-secondary rounded-lg p-2.5 text-left hover:bg-muted transition-colors">
                                          <div>
                                            <p className="text-sm font-medium text-foreground">{ptProf?.profile?.full_name || "Patient"}</p>
                                            <p className="text-[10px] text-muted-foreground">{ptProf?.risk_level} risk · {ptProf?.due_date ? `Due ${new Date(ptProf.due_date).toLocaleDateString()}` : ""}</p>
                                          </div>
                                          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {c.approval_status === "pending" && (
                                <div className="flex flex-col gap-2 pt-2">
                                  <Textarea placeholder="Rejection reason (required if rejecting)..." value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} rows={2} />
                                  <div className="flex gap-2">
                                    <Button size="sm" onClick={() => handleClinicianApproval(c.id, c.user_id, true)} className="gradient-maternal-green text-primary-foreground">
                                      <CheckCircle className="h-4 w-4 mr-1" /> Approve
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={() => handleClinicianApproval(c.id, c.user_id, false)} className="border-destructive text-destructive">
                                      <XCircle className="h-4 w-4 mr-1" /> Reject
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* PATIENTS TAB */}
        {activeSection === "patients" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">All Patients</h3>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search patients..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-9" />
              </div>
            </div>
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-secondary">
                  <tr>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Name</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Risk</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Due Date</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Hospital</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Clinician</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium"></th>
                  </tr>
                </thead>
                <tbody>
                  {patients
                    .filter(p => {
                      if (!searchQuery) return true;
                      const prof = profiles.find((pr: any) => pr.user_id === p.user_id);
                      return prof?.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
                    })
                    .map((p: any) => {
                      const prof = profiles.find((pr: any) => pr.user_id === p.user_id);
                      const hosp = hospitals.find((h: any) => h.id === p.hospital_id);
                      const assignment = assignments.find((a: any) => a.patient_id === p.id);
                      const clinician = assignment ? clinicians.find((c: any) => c.user_id === assignment.clinician_id) : null;
                      const riskColors: Record<string, string> = {
                        high: "bg-destructive/10 text-destructive",
                        medium: "bg-maternal-amber-light text-maternal-amber",
                        low: "bg-maternal-green-light text-accent",
                      };
                      return (
                        <tr key={p.id} className="border-t border-border hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 font-medium text-foreground">{prof?.full_name || "—"}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${riskColors[p.risk_level] || ""}`}>{p.risk_level}</span>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">{p.due_date ? new Date(p.due_date).toLocaleDateString() : "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">{hosp?.name || "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">{clinician?.profile?.full_name || "Unassigned"}</td>
                          <td className="px-4 py-3">
                            <Button size="sm" variant="ghost" onClick={() => openPatientDetail(p.id)} className="h-7 text-xs">
                              <Eye className="h-3.5 w-3.5 mr-1" /> View
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* ASSIGN - Checklist style */}
        {activeSection === "assign" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3 className="text-lg font-semibold text-foreground mb-2">Assign Clinician to Patient</h3>
            <p className="text-xs text-muted-foreground mb-4">Unassigned patients are listed below. Click "Assign" to pick a clinician.</p>

            {unassignedPatients.length === 0 ? (
              <div className="bg-card rounded-xl p-12 border border-border text-center">
                <CheckCircle className="h-10 w-10 text-accent mx-auto mb-3" />
                <p className="text-foreground font-medium">All patients are assigned</p>
                <p className="text-xs text-muted-foreground mt-1">No unassigned patients at this time.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {unassignedPatients.map((p: any) => {
                  const prof = profiles.find((pr: any) => pr.user_id === p.user_id);
                  const hosp = hospitals.find((h: any) => h.id === p.hospital_id);
                  const riskColors: Record<string, string> = {
                    high: "border-destructive/30 bg-destructive/5",
                    medium: "border-maternal-amber/30 bg-maternal-amber-light",
                    low: "border-accent/20 bg-maternal-green-light",
                  };
                  return <UnassignedPatientCard
                    key={p.id}
                    patient={p}
                    profileName={prof?.full_name || "Unknown Patient"}
                    hospitalName={hosp?.name}
                    riskClass={riskColors[p.risk_level] || ""}
                    approvedClinicians={approvedClinicians}
                    onAssign={(clinicianUserId) => handleAssignClinician(p.id, clinicianUserId)}
                  />;
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* CALL RECORDINGS */}
        {activeSection === "recordings" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3 className="text-lg font-semibold text-foreground mb-4">Call Recordings & Transcriptions</h3>
            {recordings.length === 0 ? (
              <div className="bg-card rounded-xl p-12 border border-border text-center">
                <Mic className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No call recordings yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recordings.map((rec: any) => {
                  const ptProf = getPatientProfile(rec.patient_id);
                  const clinicianName = getProfileName(rec.clinician_id);
                  return (
                    <div key={rec.id} className="bg-card rounded-xl border border-border p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${rec.call_type === "video" ? "bg-maternal-purple-light" : "bg-maternal-green-light"}`}>
                            {rec.call_type === "video" ? <Video className="h-4 w-4 text-maternal-purple" /> : <Mic className="h-4 w-4 text-accent" />}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {ptProf?.profile?.full_name || "Patient"} → {clinicianName}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {new Date(rec.created_at).toLocaleString()} · {rec.duration_seconds ? `${Math.round(rec.duration_seconds / 60)}m` : "—"} · {rec.call_type}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${statusBadge(rec.status)}`}>
                          {rec.status}
                        </span>
                      </div>
                      {rec.transcription && (
                        <div className="bg-secondary rounded-lg p-3 mt-2">
                          <p className="text-[10px] font-semibold text-muted-foreground mb-1">Transcription</p>
                          <p className="text-xs text-foreground leading-relaxed">{rec.transcription}</p>
                        </div>
                      )}
                      {rec.recording_url && (
                        <a href={rec.recording_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-2 text-xs text-primary hover:underline">
                          <Mic className="h-3 w-3" /> Play Recording
                        </a>
                      )}
                      {rec.review_notes && (
                        <div className="bg-maternal-amber-light rounded-lg p-2 mt-2">
                          <p className="text-[10px] text-maternal-amber font-medium">Review Notes: {rec.review_notes}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* COMMUNITY MONITORING */}
        {activeSection === "community" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3 className="text-lg font-semibold text-foreground mb-1">Community Chat Monitor</h3>
            <p className="text-xs text-muted-foreground mb-4">Read-only view of the Mamas community chat for moderation purposes.</p>
            <div className="bg-card rounded-xl border border-border p-4 max-h-[70vh] overflow-y-auto space-y-2">
              {communityMessages.length === 0 ? (
                <div className="text-center py-12">
                  <MessageCircle className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">No community messages yet</p>
                </div>
              ) : (
                [...communityMessages].reverse().map((msg: any) => {
                  const prof = profiles.find((pr: any) => pr.user_id === msg.user_id);
                  return (
                    <div key={msg.id} className="flex items-start gap-2 py-1.5 border-b border-border last:border-0">
                      <div className="w-7 h-7 rounded-full bg-maternal-purple-light flex items-center justify-center shrink-0 mt-0.5">
                        <Users className="h-3.5 w-3.5 text-maternal-purple" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="text-xs font-semibold text-foreground">{prof?.community_display_name || prof?.full_name || "Mama"}</span>
                          <span className="text-[10px] text-muted-foreground">{prof?.full_name ? `(${prof.full_name})` : ""}</span>
                          <span className="text-[10px] text-muted-foreground ml-auto shrink-0">
                            {new Date(msg.created_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <p className="text-sm text-foreground">{msg.content}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}

        {/* USERS */}
        {activeSection === "users" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3 className="text-lg font-semibold text-foreground mb-4">All Users</h3>
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-secondary">
                  <tr>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Name</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Roles</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u: any) => (
                    <tr key={u.id} className="border-t border-border">
                      <td className="px-4 py-3 font-medium text-foreground">{u.full_name || "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {u.roles.map((r: string) => (
                            <span key={r} className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-maternal-purple-light text-maternal-purple">{r}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* EDUCATION */}
        {activeSection === "education" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">Patient Education Content</h3>
              <Button size="sm" onClick={() => {
                setEditingArticle("new");
                setArticleForm({ title: "", content: "", summary: "", pregnancy_week: "", category: "general", external_link: "", published: false });
              }} className="gradient-maternal text-primary-foreground">
                <Plus className="h-4 w-4 mr-1" /> Add Article
              </Button>
            </div>

            {/* Article Form */}
            {editingArticle && (
              <div className="bg-card rounded-lg border border-border p-5 mb-6 space-y-4">
                <h4 className="font-semibold text-foreground">{editingArticle === "new" ? "New Article" : "Edit Article"}</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Title *</Label>
                    <Input value={articleForm.title} onChange={e => setArticleForm({ ...articleForm, title: e.target.value })} placeholder="Article title" className="mt-1" />
                  </div>
                  <div>
                    <Label>Pregnancy Week (1-42) *</Label>
                    <Input type="number" min={1} max={42} value={articleForm.pregnancy_week} onChange={e => setArticleForm({ ...articleForm, pregnancy_week: e.target.value })} placeholder="e.g. 12" className="mt-1" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Category</Label>
                    <Select value={articleForm.category} onValueChange={v => setArticleForm({ ...articleForm, category: v })}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">General</SelectItem>
                        <SelectItem value="nutrition">Nutrition</SelectItem>
                        <SelectItem value="fitness">Fitness</SelectItem>
                        <SelectItem value="wellness">Wellness</SelectItem>
                        <SelectItem value="safety">Safety</SelectItem>
                        <SelectItem value="birth-prep">Birth Prep</SelectItem>
                        <SelectItem value="postpartum">Postpartum</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>External Link</Label>
                    <Input value={articleForm.external_link} onChange={e => setArticleForm({ ...articleForm, external_link: e.target.value })} placeholder="https://..." className="mt-1" />
                  </div>
                </div>
                <div>
                  <Label>Summary</Label>
                  <Input value={articleForm.summary} onChange={e => setArticleForm({ ...articleForm, summary: e.target.value })} placeholder="Brief summary" className="mt-1" />
                </div>
                <div>
                  <Label>Content *</Label>
                  <Textarea value={articleForm.content} onChange={e => setArticleForm({ ...articleForm, content: e.target.value })} placeholder="Full article content..." className="mt-1" rows={5} />
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="published" checked={articleForm.published} onChange={e => setArticleForm({ ...articleForm, published: e.target.checked })} />
                  <label htmlFor="published" className="text-sm text-foreground">Published (visible to patients)</label>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setEditingArticle(null)}>Cancel</Button>
                  <Button className="gradient-maternal text-primary-foreground" onClick={async () => {
                    if (!articleForm.title || !articleForm.content || !articleForm.pregnancy_week) {
                      toast({ title: "Fill in required fields", variant: "destructive" });
                      return;
                    }
                    const currentUser = (await supabase.auth.getUser()).data.user;
                    const payload = {
                      title: articleForm.title,
                      content: articleForm.content,
                      summary: articleForm.summary || null,
                      pregnancy_week: parseInt(articleForm.pregnancy_week),
                      category: articleForm.category,
                      external_link: articleForm.external_link || null,
                      published: articleForm.published,
                      created_by: currentUser?.id,
                    };
                    if (editingArticle === "new") {
                      const { error } = await supabase.from("education_articles").insert(payload as any);
                      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
                      toast({ title: "Article created" });
                    } else {
                      const { error } = await supabase.from("education_articles").update(payload as any).eq("id", editingArticle);
                      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
                      toast({ title: "Article updated" });
                    }
                    setEditingArticle(null);
                    fetchData();
                  }}>
                    {editingArticle === "new" ? "Create" : "Update"}
                  </Button>
                </div>
              </div>
            )}

            {/* Articles Table */}
            <div className="bg-card rounded-lg border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-secondary">
                  <tr>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Week</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Title</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Category</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Status</th>
                    <th className="text-right px-4 py-3 text-muted-foreground font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {educationArticles.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground text-sm">No articles yet. Add your first one!</td></tr>
                  ) : (
                    educationArticles.map((a: any) => (
                      <tr key={a.id} className="border-t border-border">
                        <td className="px-4 py-3 font-medium text-foreground">Week {a.pregnancy_week}</td>
                        <td className="px-4 py-3 text-foreground">{a.title}</td>
                        <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-secondary text-secondary-foreground">{a.category}</span></td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${a.published ? "bg-maternal-green-light text-accent" : "bg-maternal-amber-light text-maternal-amber"}`}>
                            {a.published ? "Published" : "Draft"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1">
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => {
                              setEditingArticle(a.id);
                              setArticleForm({
                                title: a.title,
                                content: a.content,
                                summary: a.summary || "",
                                pregnancy_week: String(a.pregnancy_week),
                                category: a.category,
                                external_link: a.external_link || "",
                                published: a.published,
                              });
                            }}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={async () => {
                              await supabase.from("education_articles").delete().eq("id", a.id);
                              toast({ title: "Article deleted" });
                              fetchData();
                            }}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}


        {activeSection === "settings" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-lg">
            <h3 className="text-lg font-semibold text-foreground mb-4">Notification Settings</h3>
            <NotificationSettings role="operator" />
          </motion.div>
        )}
      </div>

      {/* PATIENT DETAIL DIALOG */}
      <Dialog open={!!selectedPatient} onOpenChange={(open) => { if (!open) setSelectedPatient(null); }}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{selectedPatient?.profile?.full_name || "Patient Details"}</DialogTitle>
          </DialogHeader>
          {selectedPatient && (
            <div className="space-y-4">
              {/* Basic Info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <InfoCard label="Risk Level" value={selectedPatient.risk_level} icon={AlertTriangle} />
                <InfoCard label="Due Date" value={selectedPatient.due_date ? new Date(selectedPatient.due_date).toLocaleDateString() : "—"} icon={Baby} />
                <InfoCard label="Blood Type" value={selectedPatient.blood_type || "—"} icon={Heart} />
                <InfoCard label="Hospital" value={hospitals.find((h: any) => h.id === selectedPatient.hospital_id)?.name || "—"} icon={Building2} />
              </div>

              {/* Emergency Contact */}
              {(selectedPatient.emergency_contact_name || selectedPatient.emergency_contact_phone) && (
                <div className="bg-destructive/5 rounded-lg p-3 border border-destructive/15">
                  <p className="text-[10px] font-semibold text-destructive mb-1">Emergency Contact</p>
                  <p className="text-sm text-foreground">{selectedPatient.emergency_contact_name} · {selectedPatient.emergency_contact_phone}</p>
                </div>
              )}

              {/* Assigned Clinician */}
              {(() => {
                const assignment = assignments.find((a: any) => a.patient_id === selectedPatient.id);
                const clin = assignment ? clinicians.find((c: any) => c.user_id === assignment.clinician_id) : null;
                return assignment ? (
                  <div className="bg-maternal-green-light rounded-lg p-3 border border-accent/15">
                    <p className="text-[10px] font-semibold text-accent mb-1">Assigned Clinician</p>
                    <p className="text-sm font-medium text-foreground">{clin?.profile?.full_name || getProfileName(assignment.clinician_id)}</p>
                    {clin && <p className="text-[10px] text-muted-foreground">{clin.specialization} · Rating: {Number(clin.rating_score).toFixed(1)} · Avg Response: {Number(clin.avg_response_time_minutes).toFixed(0)}m</p>}
                  </div>
                ) : (
                  <div className="bg-maternal-amber-light rounded-lg p-3 border border-maternal-amber/15">
                    <p className="text-xs text-maternal-amber font-medium">No clinician assigned</p>
                  </div>
                );
              })()}

              {/* Recent Check-ins */}
              <div>
                <p className="text-sm font-semibold text-foreground mb-2">Recent Check-ins</p>
                {patientCheckins.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No check-ins recorded</p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {patientCheckins.slice(0, 5).map((ci: any) => (
                      <div key={ci.id} className="bg-secondary rounded-lg p-2.5">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-foreground">Wellbeing: {ci.wellbeing_score}/5</span>
                          <span className="text-[10px] text-muted-foreground">{new Date(ci.created_at).toLocaleDateString()}</span>
                        </div>
                        {ci.symptoms?.length > 0 && <p className="text-[10px] text-muted-foreground">Symptoms: {ci.symptoms.join(", ")}</p>}
                        {ci.fetal_movement && <p className="text-[10px] text-muted-foreground">Fetal Movement: {ci.fetal_movement}</p>}
                        {ci.risk_level === "high" && <p className="text-[10px] text-destructive font-medium">⚠ Flagged as high risk</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Vitals */}
              <div>
                <p className="text-sm font-semibold text-foreground mb-2">Recent Vitals</p>
                {patientVitals.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No vitals recorded</p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {patientVitals.slice(0, 5).map((v: any) => (
                      <div key={v.id} className="bg-secondary rounded-lg p-2.5 flex items-center gap-4 text-xs">
                        <span className="text-muted-foreground">{new Date(v.created_at).toLocaleDateString()}</span>
                        {v.bp_systolic && <span className="text-foreground">BP: {v.bp_systolic}/{v.bp_diastolic}</span>}
                        {v.temperature && <span className="text-foreground">Temp: {v.temperature}°C</span>}
                        {v.blood_sugar && <span className="text-foreground">Sugar: {v.blood_sugar}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Call Recordings */}
              <div>
                <p className="text-sm font-semibold text-foreground mb-2">Call History</p>
                {patientRecordings.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No call recordings</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {patientRecordings.map((rec: any) => (
                      <div key={rec.id} className="bg-secondary rounded-lg p-2.5">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            {rec.call_type === "video" ? <Video className="h-3.5 w-3.5 text-maternal-purple" /> : <Mic className="h-3.5 w-3.5 text-accent" />}
                            <span className="text-xs font-medium text-foreground">{rec.call_type} call</span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] ${statusBadge(rec.status)}`}>{rec.status}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground">{new Date(rec.created_at).toLocaleDateString()}</span>
                        </div>
                        {rec.duration_seconds && <p className="text-[10px] text-muted-foreground">Duration: {Math.round(rec.duration_seconds / 60)}m {rec.duration_seconds % 60}s</p>}
                        {rec.transcription && <p className="text-[10px] text-foreground mt-1 bg-card p-2 rounded">{rec.transcription}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }: any) {
  return (
    <div className="bg-card rounded-xl p-4 border border-border">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        <Icon className={`h-4 w-4 ${color}`} />
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
    </div>
  );
}

function InfoCard({ label, value, icon: Icon }: { label: string; value: string; icon: any }) {
  return (
    <div className="bg-secondary rounded-lg p-2.5">
      <div className="flex items-center gap-1.5 mb-0.5">
        <Icon className="h-3 w-3 text-muted-foreground" />
        <span className="text-[10px] text-muted-foreground">{label}</span>
      </div>
      <p className="text-sm font-medium text-foreground capitalize">{value}</p>
    </div>
  );
}

function UnassignedPatientCard({ patient, profileName, hospitalName, riskClass, approvedClinicians, onAssign }: any) {
  const [showPicker, setShowPicker] = useState(false);

  return (
    <div className={`rounded-xl border p-4 ${riskClass}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-foreground">{profileName}</p>
          <p className="text-[10px] text-muted-foreground">
            {patient.risk_level} risk · {hospitalName || "No hospital"} · {patient.due_date ? `Due ${new Date(patient.due_date).toLocaleDateString()}` : "No due date"}
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setShowPicker(!showPicker)} className="h-8 text-xs">
          <UserPlus className="h-3.5 w-3.5 mr-1" /> Assign
        </Button>
      </div>
      <AnimatePresence>
        {showPicker && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3 pt-3 border-t border-border space-y-2">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase">Available Clinicians (by rating)</p>
              {approvedClinicians
                .sort((a: any, b: any) => Number(b.rating_score) - Number(a.rating_score))
                .map((c: any) => (
                  <div key={c.id} className="flex items-center justify-between bg-card rounded-lg p-2.5 border border-border">
                    <div>
                      <p className="text-sm font-medium text-foreground">{c.profile?.full_name || "Clinician"}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {c.specialization} · <Star className="inline h-3 w-3 text-maternal-amber fill-current" /> {Number(c.rating_score).toFixed(1)} · {Number(c.avg_response_time_minutes).toFixed(0)}m avg
                      </p>
                    </div>
                    <Button size="sm" onClick={() => { onAssign(c.user_id); setShowPicker(false); }} className="h-7 text-xs gradient-maternal text-primary-foreground">
                      Assign & Notify
                    </Button>
                  </div>
                ))}
              {approvedClinicians.length === 0 && <p className="text-xs text-muted-foreground">No approved clinicians available.</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
