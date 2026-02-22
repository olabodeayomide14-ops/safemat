import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import {
  Shield, Building2, Users, Activity, LogOut,
  CheckCircle, XCircle, Clock, BarChart3, Stethoscope, Star,
  ChevronDown, ChevronUp, Phone, Mail, UserPlus,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function OperatorDashboard() {
  const { signOut } = useAuth();
  const [activeSection, setActiveSection] = useState<"overview" | "hospitals" | "clinicians" | "users" | "assign">("overview");
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [clinicians, setClinicians] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalHospitals: 0, pendingHospitals: 0, totalPatients: 0, totalClinicians: 0, pendingClinicians: 0 });
  const [expandedHospital, setExpandedHospital] = useState<string | null>(null);
  const [expandedClinician, setExpandedClinician] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Assignment state
  const [assignClinicianId, setAssignClinicianId] = useState("");
  const [assignPatientId, setAssignPatientId] = useState("");

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    const [hospitalsRes, patientsRes, rolesRes, profilesRes, clinicianProfilesRes] = await Promise.all([
      supabase.from("hospitals").select("*").order("created_at", { ascending: false }),
      supabase.from("patients").select("*", { count: "exact" }),
      supabase.from("user_roles").select("*"),
      supabase.from("profiles").select("*"),
      supabase.from("clinician_profiles").select("*").order("created_at", { ascending: false }),
    ]);

    const allHospitals = hospitalsRes.data || [];
    const allRoles = rolesRes.data || [];
    const allProfiles = profilesRes.data || [];
    const allClinicians = clinicianProfilesRes.data || [];
    const allPatients = patientsRes.data || [];

    setHospitals(allHospitals);
    setPatients(allPatients);

    // Enrich clinician profiles with user name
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

    toast({ title: approve ? "Hospital approved ✓" : "Hospital rejected" });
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

    toast({ title: approve ? "Clinician approved ✓" : "Clinician rejected" });
    setRejectionReason("");
    setExpandedClinician(null);
    fetchData();
  };

  const handleAssignClinician = async () => {
    if (!assignClinicianId || !assignPatientId) {
      toast({ title: "Select both clinician and patient", variant: "destructive" });
      return;
    }
    const clinician = clinicians.find((c: any) => c.id === assignClinicianId);
    if (!clinician) return;

    const { error } = await supabase.from("clinician_assignments").insert({
      clinician_id: clinician.user_id,
      patient_id: assignPatientId,
      assigned_by: (await supabase.auth.getUser()).data.user?.id,
    });

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Clinician assigned to patient ✓" });
      setAssignClinicianId("");
      setAssignPatientId("");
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

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-maternal-purple flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-display font-bold text-foreground">MatSafe Operator</h1>
              <p className="text-xs text-muted-foreground">Platform Super-Admin</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={signOut}>
            <LogOut className="h-4 w-4 mr-2" /> Sign Out
          </Button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {[
            { id: "overview" as const, icon: BarChart3, label: "Overview" },
            { id: "hospitals" as const, icon: Building2, label: `Hospitals${stats.pendingHospitals ? ` (${stats.pendingHospitals})` : ""}` },
            { id: "clinicians" as const, icon: Stethoscope, label: `Clinicians/Midwives${stats.pendingClinicians ? ` (${stats.pendingClinicians})` : ""}` },
            { id: "assign" as const, icon: UserPlus, label: "Assign" },
            { id: "users" as const, icon: Users, label: "Users" },
          ].map(({ id, icon: Icon, label }) => (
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

            {/* Quick pending lists */}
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
                <h3 className="text-sm font-semibold text-foreground mb-3">Pending Clinician Approvals</h3>
                {clinicians.filter((c: any) => c.approval_status === "pending").length === 0 ? (
                  <div className="bg-card rounded-xl p-6 border border-border text-center">
                    <CheckCircle className="h-6 w-6 text-accent mx-auto mb-1" />
                    <p className="text-muted-foreground text-xs">All clear</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {clinicians.filter((c: any) => c.approval_status === "pending").slice(0, 3).map((c: any) => (
                      <div key={c.id} className="bg-card rounded-xl p-3 border border-border flex items-center justify-between">
                        <div>
                          <p className="font-medium text-foreground text-sm">{c.profile?.full_name || "Clinician"}</p>
                          <p className="text-[10px] text-muted-foreground">{c.specialization} · License: {c.license_number}</p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => setActiveSection("clinicians")} className="h-7 text-xs">Review</Button>
                      </div>
                    ))}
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
              {hospitals.map((h: any) => (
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
                          <span className="text-[10px] text-muted-foreground">{h.hospital_type || "general"}</span>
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
                            <div><span className="text-muted-foreground text-xs">Email:</span><p className="font-medium text-foreground">{(h as any).email || "—"}</p></div>
                            <div><span className="text-muted-foreground text-xs">Website:</span><p className="font-medium text-foreground">{(h as any).website || "—"}</p></div>
                            <div><span className="text-muted-foreground text-xs">Registration #:</span><p className="font-medium text-foreground">{(h as any).registration_number || "—"}</p></div>
                            <div><span className="text-muted-foreground text-xs">License #:</span><p className="font-medium text-foreground">{(h as any).license_number || "—"}</p></div>
                            <div><span className="text-muted-foreground text-xs">Contact Person:</span><p className="font-medium text-foreground">{(h as any).contact_person_name || "—"} · {(h as any).contact_person_phone || "—"}</p></div>
                            <div><span className="text-muted-foreground text-xs">Beds / Type:</span><p className="font-medium text-foreground">{(h as any).num_beds || "—"} beds · {(h as any).hospital_type || "—"}</p></div>
                          </div>
                          <div><span className="text-muted-foreground text-xs">Terms Accepted:</span><p className="font-medium text-foreground">{(h as any).terms_accepted ? "✓ Yes" : "✗ No"}</p></div>
                          {h.approval_status === "rejected" && (h as any).rejection_reason && (
                            <div className="bg-destructive/5 rounded-lg p-3">
                              <p className="text-xs text-destructive font-medium">Rejection Reason: {(h as any).rejection_reason}</p>
                            </div>
                          )}
                          {h.approval_status === "pending" && (
                            <div className="flex flex-col gap-2 pt-2">
                              <Textarea
                                placeholder="Rejection reason (required if rejecting)..."
                                value={rejectionReason}
                                onChange={e => setRejectionReason(e.target.value)}
                                rows={2}
                              />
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
              ))}
            </div>
          </motion.div>
        )}

        {/* CLINICIANS */}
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
                {clinicians.map((c: any) => (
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
                              <div><span className="text-muted-foreground text-xs">License #:</span><p className="font-medium text-foreground">{c.license_number}</p></div>
                              <div><span className="text-muted-foreground text-xs">Specialization:</span><p className="font-medium text-foreground">{c.specialization}</p></div>
                              <div><span className="text-muted-foreground text-xs">Experience:</span><p className="font-medium text-foreground">{c.years_experience} years</p></div>
                              <div><span className="text-muted-foreground text-xs">HIPAA Cert:</span><p className="font-medium text-foreground">{c.hipaa_certification || "—"}</p></div>
                              <div><span className="text-muted-foreground text-xs">Medical School:</span><p className="font-medium text-foreground">{c.medical_school || "—"} ({c.graduation_year || "—"})</p></div>
                              <div><span className="text-muted-foreground text-xs">Affiliation:</span><p className="font-medium text-foreground">{c.hospital_affiliation || "—"}</p></div>
                            </div>
                            <div className="bg-secondary rounded-lg p-3">
                              <p className="text-xs font-semibold text-muted-foreground mb-1">Hospital Superior (Verification Contact)</p>
                              <div className="flex items-center gap-4 text-sm">
                                <span className="flex items-center gap-1 text-foreground"><User className="h-3.5 w-3.5" /> {c.hospital_superior_name}</span>
                                <span className="flex items-center gap-1 text-foreground"><Phone className="h-3.5 w-3.5" /> {c.hospital_superior_phone}</span>
                                {c.hospital_superior_email && <span className="flex items-center gap-1 text-foreground"><Mail className="h-3.5 w-3.5" /> {c.hospital_superior_email}</span>}
                              </div>
                            </div>
                            {c.bio && <div><span className="text-muted-foreground text-xs">Bio:</span><p className="text-sm text-foreground">{c.bio}</p></div>}

                            {c.approval_status === "approved" && (
                              <div className="bg-maternal-green-light rounded-lg p-3">
                                <p className="text-xs font-semibold text-accent mb-1">Performance Metrics</p>
                                <div className="grid grid-cols-4 gap-2 text-center">
                                  <div><p className="text-lg font-bold text-foreground">{Number(c.rating_score).toFixed(1)}</p><p className="text-[10px] text-muted-foreground">Rating</p></div>
                                  <div><p className="text-lg font-bold text-foreground">{c.total_conversations}</p><p className="text-[10px] text-muted-foreground">Total Chats</p></div>
                                  <div><p className="text-lg font-bold text-foreground">{c.successful_conversations}</p><p className="text-[10px] text-muted-foreground">Successful</p></div>
                                  <div><p className="text-lg font-bold text-foreground">{Number(c.avg_response_time_minutes).toFixed(0)}m</p><p className="text-[10px] text-muted-foreground">Avg Response</p></div>
                                </div>
                              </div>
                            )}

                            {c.approval_status === "rejected" && c.rejection_reason && (
                              <div className="bg-destructive/5 rounded-lg p-3">
                                <p className="text-xs text-destructive font-medium">Rejection: {c.rejection_reason}</p>
                              </div>
                            )}

                            {c.approval_status === "pending" && (
                              <div className="flex flex-col gap-2 pt-2">
                                <Textarea
                                  placeholder="Rejection reason (required if rejecting)..."
                                  value={rejectionReason}
                                  onChange={e => setRejectionReason(e.target.value)}
                                  rows={2}
                                />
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
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ASSIGN CLINICIAN */}
        {activeSection === "assign" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-md">
            <div className="bg-card rounded-2xl p-6 border border-border">
              <h3 className="text-lg font-display font-bold text-foreground mb-2">Assign Clinician to Patient</h3>
              <p className="text-xs text-muted-foreground mb-4">
                Only approved clinicians can be assigned. Assignments determine which clinician monitors each patient.
              </p>
              <div className="space-y-4">
                <div>
                  <Label>Clinician</Label>
                  <Select value={assignClinicianId} onValueChange={setAssignClinicianId}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="Select clinician..." /></SelectTrigger>
                    <SelectContent>
                      {approvedClinicians.map((c: any) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.profile?.full_name || "Clinician"} — {c.specialization} (★ {Number(c.rating_score).toFixed(1)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Patient</Label>
                  <Select value={assignPatientId} onValueChange={setAssignPatientId}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="Select patient..." /></SelectTrigger>
                    <SelectContent>
                      {patients.map((p: any) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.id.slice(0, 8)}... — {p.risk_level} risk {p.due_date ? `· Due ${new Date(p.due_date).toLocaleDateString()}` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleAssignClinician} className="w-full gradient-maternal text-primary-foreground" disabled={!assignClinicianId || !assignPatientId}>
                  <UserPlus className="mr-2 h-4 w-4" /> Assign Clinician
                </Button>
              </div>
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
      </div>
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

function User({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
  );
}
