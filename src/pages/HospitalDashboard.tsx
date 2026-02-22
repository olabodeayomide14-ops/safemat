import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import {
  Building2, Users, UserPlus, Activity, LogOut,
  ChevronRight, Plus, BarChart3, Stethoscope, MessageCircle,
  Copy, CheckCircle, Key, RefreshCw, Settings, Trash2,
} from "lucide-react";
import { motion } from "framer-motion";
import { ClinicianChat } from "@/components/clinician/ClinicianChat";
import { NotificationSettings } from "@/components/NotificationSettings";

interface EnrolledDoctor {
  email: string;
  name: string;
  tempPassword: string;
}

export default function HospitalDashboard() {
  const { user, signOut, userRole } = useAuth();
  const [activeSection, setActiveSection] = useState<"overview" | "doctors" | "patients" | "enroll" | "chat" | "generate-codes" | "settings">(
    userRole === "hospital_secondary_admin" ? "generate-codes" : "overview"
  );
  const [hospitalAdmin, setHospitalAdmin] = useState<any>(null);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalPatients: 0, totalDoctors: 0, highRisk: 0 });
  const [chatTargetId, setChatTargetId] = useState<string | null>(null);
  const [chatTargetName, setChatTargetName] = useState<string>("");

  // Enroll form
  const [enrollEmail, setEnrollEmail] = useState("");
  const [enrollName, setEnrollName] = useState("");
  const [enrollPassword, setEnrollPassword] = useState("");
  const [enrolling, setEnrolling] = useState(false);
  const [enrolledDoctor, setEnrolledDoctor] = useState<EnrolledDoctor | null>(null);

  // Patient code generation
  const [generatedCodes, setGeneratedCodes] = useState<any[]>([]);
  const [generating, setGenerating] = useState(false);

  const isPrimary = userRole === "hospital_primary_admin";
  const isSecondary = userRole === "hospital_secondary_admin";

  useEffect(() => {
    if (!user) return;
    fetchData();
  }, [user]);

  const fetchData = async () => {
    if (!user) return;

    const { data: adminData } = await supabase
      .from("hospital_admins")
      .select("*, hospitals(*)")
      .eq("user_id", user.id)
      .single();

    if (adminData) {
      setHospitalAdmin(adminData);

      // Fetch patients
      let patientQuery = supabase.from("patients").select("*");
      if (isPrimary && adminData.hospital_id) {
        patientQuery = patientQuery.eq("hospital_id", adminData.hospital_id);
      } else {
        patientQuery = patientQuery.eq("enrolled_by", user.id);
      }
      const { data: patientsData } = await patientQuery;
      setPatients(patientsData || []);

      // Fetch doctors (primary only)
      if (isPrimary && adminData.hospital_id) {
        const { data: doctorsData } = await supabase
          .from("hospital_admins")
          .select("*")
          .eq("hospital_id", adminData.hospital_id)
          .eq("admin_type", "secondary");
        setDoctors(doctorsData || []);

        const highRisk = (patientsData || []).filter((p: any) => p.risk_level === "high").length;
        setStats({
          totalPatients: patientsData?.length || 0,
          totalDoctors: doctorsData?.length || 0,
          highRisk,
        });
      }

      // Fetch generated codes (secondary only)
      if (isSecondary) {
        const { data: codes } = await supabase
          .from("patient_codes")
          .select("*")
          .eq("created_by", user.id)
          .order("created_at", { ascending: false });
        setGeneratedCodes(codes || []);
      }
    }
  };

  const handleEnrollDoctor = async () => {
    if (!hospitalAdmin?.hospital_id || !enrollEmail || !enrollName || !enrollPassword) return;
    setEnrolling(true);

    try {
      const { data, error } = await supabase.functions.invoke("enroll-user", {
        body: {
          email: enrollEmail,
          password: enrollPassword,
          fullName: enrollName,
          role: "hospital_secondary_admin",
          hospitalId: hospitalAdmin.hospital_id,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      // Show credentials
      setEnrolledDoctor({
        email: enrollEmail,
        name: enrollName,
        tempPassword: enrollPassword,
      });

      toast({ title: "Doctor enrolled successfully ✓" });
      setEnrollEmail("");
      setEnrollName("");
      setEnrollPassword("");
      fetchData();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setEnrolling(false);
    }
  };

  const generatePatientCode = async () => {
    if (!hospitalAdmin?.hospital_id || !user) return;
    setGenerating(true);

    try {
      // Check max 2 unused codes
      const unusedCount = generatedCodes.filter(c => !c.used_by).length;
      if (unusedCount >= 2) {
        toast({ title: "Limit reached", description: "You can only have 2 unused codes at a time. Cancel an existing code first.", variant: "destructive" });
        setGenerating(false);
        return;
      }

      const code = `MAT-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      const { error } = await supabase.from("patient_codes").insert({
        code,
        hospital_id: hospitalAdmin.hospital_id,
        created_by: user.id,
      });

      if (error) throw error;
      toast({ title: "Code generated!", description: code });
      fetchData();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const cancelCode = async (codeId: string) => {
    try {
      const { error } = await supabase.from("patient_codes").delete().eq("id", codeId).is("used_by", null);
      if (error) throw error;
      toast({ title: "Code cancelled" });
      fetchData();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard!" });
  };

  // Chat view
  if (activeSection === "chat" && chatTargetId) {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="max-w-6xl mx-auto flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setActiveSection("patients")}>← Back</Button>
            <h1 className="text-lg font-display font-bold text-foreground">Chat with {chatTargetName}</h1>
          </div>
        </header>
        <div className="max-w-3xl mx-auto h-[calc(100vh-73px)]">
          <ClinicianChat otherUserId={chatTargetId} otherUserName={chatTargetName} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-maternal flex items-center justify-center">
              <Building2 className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-display font-bold text-foreground">
                {(hospitalAdmin?.hospitals as any)?.name || "Hospital Admin"}
              </h1>
              <p className="text-xs text-muted-foreground">
                {isPrimary ? "Primary Administrator" : "Doctor Portal"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setActiveSection("settings")} className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center hover:bg-muted transition-colors" aria-label="Settings">
              <Settings className="h-4.5 w-4.5 text-muted-foreground" />
            </button>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-2" /> Sign Out
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        {/* Navigation */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {isPrimary && (
            <>
              <NavButton active={activeSection === "overview"} onClick={() => setActiveSection("overview")} icon={BarChart3} label="Overview" />
              <NavButton active={activeSection === "doctors"} onClick={() => setActiveSection("doctors")} icon={Stethoscope} label="Doctors" />
              <NavButton active={activeSection === "patients"} onClick={() => setActiveSection("patients")} icon={Users} label="Patients" />
              <NavButton active={activeSection === "enroll"} onClick={() => setActiveSection("enroll")} icon={UserPlus} label="Add Doctor" />
              <NavButton active={activeSection === "settings"} onClick={() => setActiveSection("settings")} icon={Settings} label="Settings" />
            </>
          )}
          {isSecondary && (
            <>
              <NavButton active={activeSection === "generate-codes"} onClick={() => setActiveSection("generate-codes")} icon={Key} label="Patient Codes" />
              <NavButton active={activeSection === "patients"} onClick={() => setActiveSection("patients")} icon={Users} label="My Patients" />
              <NavButton active={activeSection === "settings"} onClick={() => setActiveSection("settings")} icon={Settings} label="Settings" />
            </>
          )}
        </div>

        {/* Overview - Primary Only */}
        {activeSection === "overview" && isPrimary && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <StatCard label="Total Patients" value={stats.totalPatients} icon={Users} color="text-primary" />
              <StatCard label="Registered Doctors" value={stats.totalDoctors} icon={Activity} color="text-accent" />
              <StatCard label="High Risk Patients" value={stats.highRisk} icon={Activity} color="text-destructive" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-4">Recent Patients</h3>
            <PatientTable patients={patients.slice(0, 10)} />
          </motion.div>
        )}

        {/* Doctors - Primary Only */}
        {activeSection === "doctors" && isPrimary && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3 className="text-lg font-semibold text-foreground mb-4">Registered Doctors</h3>
            {doctors.length === 0 ? (
              <EmptyState text="No doctors registered yet" />
            ) : (
              <div className="space-y-3">
                {doctors.map(doc => (
                  <div key={doc.id} className="bg-card rounded-xl p-4 border border-border flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-maternal-green-light flex items-center justify-center">
                        <Stethoscope className="w-5 h-5 text-accent" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">Doctor</p>
                        <p className="text-xs text-muted-foreground">Secondary Admin · ID: {doc.user_id?.slice(0, 8)}...</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Patients */}
        {activeSection === "patients" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3 className="text-lg font-semibold text-foreground mb-4">
              {isPrimary ? "All Patients" : "My Enrolled Patients"}
            </h3>
            <PatientTable patients={patients} />
          </motion.div>
        )}

        {/* Enroll Doctor - Primary Only */}
        {activeSection === "enroll" && isPrimary && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-md">
            {enrolledDoctor ? (
              <div className="bg-card rounded-2xl p-6 border border-border">
                <div className="text-center mb-4">
                  <div className="w-14 h-14 rounded-full bg-maternal-green-light flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="w-7 h-7 text-accent" />
                  </div>
                  <h3 className="text-lg font-display font-bold text-foreground">Doctor Enrolled Successfully</h3>
                  <p className="text-sm text-muted-foreground mt-1">Share these credentials with the doctor. They must change their password on first login.</p>
                </div>

                <div className="space-y-3 bg-secondary rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Name</p>
                      <p className="font-medium text-foreground">{enrolledDoctor.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Email</p>
                      <p className="font-medium text-foreground">{enrolledDoctor.email}</p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => copyToClipboard(enrolledDoctor.email)}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Temporary Password</p>
                      <p className="font-mono font-medium text-foreground">{enrolledDoctor.tempPassword}</p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => copyToClipboard(enrolledDoctor.tempPassword)}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <p className="text-xs text-destructive mt-3 text-center font-medium">
                  ⚠️ The doctor must change this password after first login
                </p>

                <Button onClick={() => setEnrolledDoctor(null)} className="w-full mt-4 gradient-maternal text-primary-foreground">
                  <Plus className="mr-2 h-4 w-4" /> Enroll Another Doctor
                </Button>
              </div>
            ) : (
              <div className="bg-card rounded-2xl p-6 border border-border">
                <h3 className="text-lg font-display font-bold text-foreground mb-4">Add Doctor</h3>
                <p className="text-xs text-muted-foreground mb-4">
                  Create login credentials for a doctor. They'll use these to access the Doctor Portal.
                </p>
                <div className="space-y-4">
                  <div>
                    <Label>Full Name</Label>
                    <Input value={enrollName} onChange={e => setEnrollName(e.target.value)} placeholder="Dr. Full Name" className="mt-1" />
                  </div>
                  <div>
                    <Label>Email</Label>
                    <Input type="email" value={enrollEmail} onChange={e => setEnrollEmail(e.target.value)} placeholder="doctor@hospital.com" className="mt-1" />
                  </div>
                  <div>
                    <Label>Temporary Password</Label>
                    <Input type="text" value={enrollPassword} onChange={e => setEnrollPassword(e.target.value)} placeholder="Set a temporary password" className="mt-1" minLength={6} />
                  </div>
                  <Button onClick={handleEnrollDoctor} disabled={enrolling || !enrollEmail || !enrollName || !enrollPassword} className="w-full gradient-maternal text-primary-foreground">
                    <Plus className="mr-2 h-4 w-4" />
                    {enrolling ? "Creating account..." : "Create Doctor Account"}
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Generate Patient Codes - Secondary (Doctor) Only */}
        {activeSection === "generate-codes" && isSecondary && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-lg">
            <div className="bg-card rounded-2xl p-6 border border-border mb-6">
              <h3 className="text-lg font-display font-bold text-foreground mb-2">Generate Patient Code</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Generate a unique code for a patient. They'll enter this code when creating their account to link them to you. Max 2 unused codes at a time.
              </p>
              <p className="text-xs text-muted-foreground mb-3">
                Unused codes: {generatedCodes.filter(c => !c.used_by).length} / 2
              </p>
              <Button onClick={generatePatientCode} disabled={generating || generatedCodes.filter(c => !c.used_by).length >= 2} className="w-full gradient-maternal text-primary-foreground">
                <Key className="mr-2 h-4 w-4" />
                {generating ? "Generating..." : "Generate New Code"}
              </Button>
            </div>

            <h4 className="text-sm font-semibold text-foreground mb-3">Generated Codes</h4>
            {generatedCodes.length === 0 ? (
              <EmptyState text="No codes generated yet" />
            ) : (
              <div className="space-y-2">
                {generatedCodes.map(c => (
                  <div key={c.id} className="bg-card rounded-xl p-4 border border-border flex items-center justify-between">
                    <div>
                      <p className="font-mono font-bold text-foreground text-lg">{c.code}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          c.used_by ? "bg-[hsl(var(--maternal-green-light))] text-accent" : "bg-[hsl(var(--maternal-amber-light))] text-[hsl(var(--maternal-amber))]"
                        }`}>
                          {c.used_by ? "✓ Used" : "Available"}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(c.created_at).toLocaleDateString()}
                        </span>
                        {!c.used_by && (
                          <span className="text-[10px] text-muted-foreground">
                            Expires: {new Date(c.expires_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {!c.used_by && (
                        <>
                          <Button size="sm" variant="ghost" onClick={() => copyToClipboard(c.code)} title="Copy code">
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => cancelCode(c.id)} className="text-destructive hover:text-destructive" title="Cancel code">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeSection === "settings" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-lg">
            <h3 className="text-lg font-semibold text-foreground mb-4">Notification Settings</h3>
            <NotificationSettings role="hospital_admin" />
          </motion.div>
        )}
      </div>
    </div>
  );
}

function NavButton({ active, onClick, icon: Icon, label }: any) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
        active
          ? "gradient-maternal text-primary-foreground"
          : "bg-secondary text-secondary-foreground hover:bg-muted"
      }`}
    >
      <Icon className="h-4 w-4" /> {label}
    </button>
  );
}

function StatCard({ label, value, icon: Icon, color }: any) {
  return (
    <div className="bg-card rounded-xl p-5 border border-border">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className={`h-5 w-5 ${color}`} />
      </div>
      <p className="text-3xl font-bold text-foreground">{value}</p>
    </div>
  );
}

function PatientTable({ patients }: { patients: any[] }) {
  if (patients.length === 0) return <EmptyState text="No patients enrolled yet" />;

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-secondary">
          <tr>
            <th className="text-left px-4 py-3 text-muted-foreground font-medium">Patient ID</th>
            <th className="text-left px-4 py-3 text-muted-foreground font-medium">Due Date</th>
            <th className="text-left px-4 py-3 text-muted-foreground font-medium">Risk</th>
          </tr>
        </thead>
        <tbody>
          {patients.map(p => (
            <tr key={p.id} className="border-t border-border">
              <td className="px-4 py-3 font-medium text-foreground text-xs">{p.id.slice(0, 8)}...</td>
              <td className="px-4 py-3 text-muted-foreground">{p.due_date ? new Date(p.due_date).toLocaleDateString() : "N/A"}</td>
              <td className="px-4 py-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                  p.risk_level === "high" ? "bg-destructive/10 text-destructive" :
                  p.risk_level === "medium" ? "bg-maternal-amber-light text-maternal-amber" :
                  "bg-maternal-green-light text-accent"
                }`}>{p.risk_level}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="bg-card rounded-xl p-12 border border-border text-center">
      <Users className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
      <p className="text-muted-foreground">{text}</p>
    </div>
  );
}
