import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import {
  Building2, Users, UserPlus, Activity, LogOut,
  ChevronRight, Plus, BarChart3, Stethoscope, MessageCircle,
  Copy, CheckCircle, Key, RefreshCw, Settings, Trash2,
  Menu, X, Moon, Sun, Shield, FileText, Bell, Home,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ClinicianChat } from "@/components/clinician/ClinicianChat";
import { NotificationSettings } from "@/components/NotificationSettings";
import { useTheme } from "@/hooks/useTheme";

interface EnrolledDoctor {
  email: string;
  name: string;
  tempPassword: string;
}

export default function HospitalDashboard() {
  const { user, signOut, userRole } = useAuth();
  const { isDark, toggle: toggleTheme } = useTheme("hospital");
  const [menuOpen, setMenuOpen] = useState(false);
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

      let patientQuery = supabase.from("patients").select("*");
      if (isPrimary && adminData.hospital_id) {
        patientQuery = patientQuery.eq("hospital_id", adminData.hospital_id);
      } else {
        patientQuery = patientQuery.eq("enrolled_by", user.id);
      }
      const { data: patientsData } = await patientQuery;
      setPatients(patientsData || []);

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

      setEnrolledDoctor({ email: enrollEmail, name: enrollName, tempPassword: enrollPassword });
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
      const unusedCount = generatedCodes.filter(c => !c.used_by).length;
      if (unusedCount >= 2) {
        toast({ title: "Limit reached", description: "You can only have 2 unused codes at a time.", variant: "destructive" });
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

  const navigateTo = (section: typeof activeSection) => {
    setActiveSection(section);
    setMenuOpen(false);
  };

  const primaryMenuItems = [
    { id: "overview" as const, icon: Home, label: "Dashboard" },
    { id: "doctors" as const, icon: Stethoscope, label: "Doctors" },
    { id: "patients" as const, icon: Users, label: "Patients" },
    { id: "enroll" as const, icon: UserPlus, label: "Add Doctor" },
    { id: "settings" as const, icon: Settings, label: "Settings" },
  ];

  const secondaryMenuItems = [
    { id: "generate-codes" as const, icon: Key, label: "Patient Codes" },
    { id: "patients" as const, icon: Users, label: "My Patients" },
    { id: "settings" as const, icon: Settings, label: "Settings" },
  ];

  const menuItems = isPrimary ? primaryMenuItems : secondaryMenuItems;

  // Chat view
  if (activeSection === "chat" && chatTargetId) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-lg border-b border-border px-4 py-3">
          <div className="max-w-3xl mx-auto flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setActiveSection("patients")}>← Back</Button>
            <h1 className="text-base font-display font-bold text-foreground truncate">Chat with {chatTargetName}</h1>
          </div>
        </header>
        <div className="max-w-3xl mx-auto h-[calc(100vh-57px)]">
          <ClinicianChat otherUserId={chatTargetId} otherUserName={chatTargetName} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Sticky Header */}
      <header className="sticky top-0 z-50 bg-card/95 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center hover:bg-muted transition-colors"
              aria-label="Menu"
            >
              {menuOpen ? <X className="w-5 h-5 text-foreground" /> : <Menu className="w-5 h-5 text-foreground" />}
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg gradient-maternal flex items-center justify-center">
                <Building2 className="w-4 h-4 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-sm font-display font-bold text-foreground truncate max-w-[180px]">
                  {(hospitalAdmin?.hospitals as any)?.name || "SafeMaternal"}
                </h1>
                <p className="text-[10px] text-muted-foreground">
                  {isPrimary ? "Admin" : "Doctor"}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center hover:bg-muted transition-colors"
              title={isDark ? "Light mode" : "Dark mode"}
            >
              {isDark ? <Sun className="h-4 w-4 text-muted-foreground" /> : <Moon className="h-4 w-4 text-muted-foreground" />}
            </button>
            <button onClick={signOut} className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center hover:bg-muted transition-colors" title="Sign Out">
              <LogOut className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-out Menu */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-foreground/20 z-40"
              onClick={() => setMenuOpen(false)}
            />
            <motion.nav
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed top-0 left-0 bottom-0 w-[270px] bg-card border-r border-border z-50 flex flex-col"
            >
              <div className="p-5 border-b border-border">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-9 h-9 rounded-xl gradient-maternal flex items-center justify-center">
                    <Building2 className="w-4 h-4 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-display font-bold text-foreground truncate max-w-[180px]">
                      {(hospitalAdmin?.hospitals as any)?.name || "SafeMaternal"}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {isPrimary ? "Primary Admin" : "Doctor Portal"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto py-3 px-3 space-y-1">
                {menuItems.map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    onClick={() => navigateTo(id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      activeSection === id
                        ? "gradient-maternal text-primary-foreground"
                        : "text-foreground hover:bg-secondary"
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                    {label}
                  </button>
                ))}
              </div>

              <div className="p-4 border-t border-border">
                <button
                  onClick={() => { signOut(); setMenuOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/8 transition-colors"
                >
                  <LogOut className="h-4.5 w-4.5" />
                  Sign Out
                </button>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>

      <div className="max-w-6xl mx-auto p-4 sm:p-6">
        {/* Overview - Primary Only */}
        {activeSection === "overview" && isPrimary && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h2 className="text-lg font-display font-bold text-foreground mb-4">Dashboard</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
              <StatCard label="Total Patients" value={stats.totalPatients} icon={Users} color="text-primary" />
              <StatCard label="Registered Doctors" value={stats.totalDoctors} icon={Stethoscope} color="text-accent" />
              <StatCard label="High Risk" value={stats.highRisk} icon={Activity} color="text-destructive" />
            </div>
            <h3 className="text-sm font-semibold text-foreground mb-3">Recent Patients</h3>
            <PatientTable patients={patients.slice(0, 10)} />
          </motion.div>
        )}

        {/* Doctors - Primary Only */}
        {activeSection === "doctors" && isPrimary && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3 className="text-lg font-display font-bold text-foreground mb-4">Registered Doctors</h3>
            {doctors.length === 0 ? (
              <EmptyState text="No doctors registered yet" />
            ) : (
              <div className="space-y-2">
                {doctors.map(doc => (
                  <div key={doc.id} className="bg-card rounded-xl p-4 border border-border flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-maternal-green-light flex items-center justify-center">
                        <Stethoscope className="w-5 h-5 text-accent" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground text-sm">Doctor</p>
                        <p className="text-[10px] text-muted-foreground">ID: {doc.user_id?.slice(0, 8)}...</p>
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
            <h3 className="text-lg font-display font-bold text-foreground mb-4">
              {isPrimary ? "All Patients" : "My Enrolled Patients"}
            </h3>
            <PatientTable patients={patients} />
          </motion.div>
        )}

        {/* Enroll Doctor - Primary Only */}
        {activeSection === "enroll" && isPrimary && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-md mx-auto">
            {enrolledDoctor ? (
              <div className="bg-card rounded-2xl p-6 border border-border">
                <div className="text-center mb-4">
                  <div className="w-14 h-14 rounded-full bg-maternal-green-light flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="w-7 h-7 text-accent" />
                  </div>
                  <h3 className="text-lg font-display font-bold text-foreground">Doctor Enrolled</h3>
                  <p className="text-xs text-muted-foreground mt-1">Share credentials with the doctor. They must change password on first login.</p>
                </div>

                <div className="space-y-3 bg-secondary rounded-xl p-4">
                  <div><p className="text-[10px] text-muted-foreground">Name</p><p className="font-medium text-foreground text-sm">{enrolledDoctor.name}</p></div>
                  <div className="flex items-center justify-between">
                    <div><p className="text-[10px] text-muted-foreground">Email</p><p className="font-medium text-foreground text-sm">{enrolledDoctor.email}</p></div>
                    <Button size="sm" variant="ghost" onClick={() => copyToClipboard(enrolledDoctor.email)}><Copy className="h-3.5 w-3.5" /></Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div><p className="text-[10px] text-muted-foreground">Temp Password</p><p className="font-mono font-medium text-foreground text-sm">{enrolledDoctor.tempPassword}</p></div>
                    <Button size="sm" variant="ghost" onClick={() => copyToClipboard(enrolledDoctor.tempPassword)}><Copy className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>

                <p className="text-[10px] text-destructive mt-3 text-center font-medium">⚠️ Doctor must change password after first login</p>
                <Button onClick={() => setEnrolledDoctor(null)} className="w-full mt-4 gradient-maternal text-primary-foreground">
                  <Plus className="mr-2 h-4 w-4" /> Enroll Another
                </Button>
              </div>
            ) : (
              <div className="bg-card rounded-2xl p-6 border border-border">
                <h3 className="text-lg font-display font-bold text-foreground mb-4">Add Doctor</h3>
                <p className="text-xs text-muted-foreground mb-4">Create login credentials for a doctor.</p>
                <div className="space-y-4">
                  <div><Label>Full Name</Label><Input value={enrollName} onChange={e => setEnrollName(e.target.value)} placeholder="Dr. Full Name" className="mt-1" /></div>
                  <div><Label>Email</Label><Input type="email" value={enrollEmail} onChange={e => setEnrollEmail(e.target.value)} placeholder="doctor@hospital.com" className="mt-1" /></div>
                  <div><Label>Temporary Password</Label><Input type="text" value={enrollPassword} onChange={e => setEnrollPassword(e.target.value)} placeholder="Set a temporary password" className="mt-1" minLength={6} /></div>
                  <Button onClick={handleEnrollDoctor} disabled={enrolling || !enrollEmail || !enrollName || !enrollPassword} className="w-full gradient-maternal text-primary-foreground">
                    <Plus className="mr-2 h-4 w-4" /> {enrolling ? "Creating..." : "Create Doctor Account"}
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Generate Patient Codes - Secondary Only */}
        {activeSection === "generate-codes" && isSecondary && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-lg mx-auto">
            <div className="bg-card rounded-2xl p-6 border border-border mb-6">
              <h3 className="text-lg font-display font-bold text-foreground mb-2">Generate Patient Code</h3>
              <p className="text-xs text-muted-foreground mb-3">
                Generate a unique code for a patient. Max 2 unused codes at a time.
              </p>
              <p className="text-[10px] text-muted-foreground mb-3">
                Unused codes: {generatedCodes.filter(c => !c.used_by).length} / 2
              </p>
              <Button onClick={generatePatientCode} disabled={generating || generatedCodes.filter(c => !c.used_by).length >= 2} className="w-full gradient-maternal text-primary-foreground">
                <Key className="mr-2 h-4 w-4" /> {generating ? "Generating..." : "Generate New Code"}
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
                          c.used_by ? "bg-maternal-green-light text-accent" : "bg-maternal-amber-light text-maternal-amber"
                        }`}>
                          {c.used_by ? "✓ Used" : "Available"}
                        </span>
                        <span className="text-[10px] text-muted-foreground">{new Date(c.created_at).toLocaleDateString()}</span>
                        {!c.used_by && <span className="text-[10px] text-muted-foreground">Exp: {new Date(c.expires_at).toLocaleDateString()}</span>}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {!c.used_by && (
                        <>
                          <Button size="sm" variant="ghost" onClick={() => copyToClipboard(c.code)}><Copy className="h-4 w-4" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => cancelCode(c.id)} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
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
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-lg mx-auto space-y-4">
            <h3 className="text-lg font-display font-bold text-foreground mb-4">Settings</h3>

            {/* Theme Toggle */}
            <div className="bg-card rounded-xl p-4 border border-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                {isDark ? <Moon className="h-5 w-5 text-primary" /> : <Sun className="h-5 w-5 text-muted-foreground" />}
                <div>
                  <p className="text-sm font-medium text-foreground">Dark Mode</p>
                  <p className="text-[10px] text-muted-foreground">Toggle for hospital interface</p>
                </div>
              </div>
              <Switch checked={isDark} onCheckedChange={toggleTheme} />
            </div>

            <h4 className="text-sm font-semibold text-foreground mt-4">Notifications</h4>
            <NotificationSettings role="hospital_admin" />
          </motion.div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }: any) {
  return (
    <div className="bg-card rounded-xl p-4 border border-border">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        <Icon className={`h-5 w-5 ${color}`} />
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
    </div>
  );
}

function PatientTable({ patients }: { patients: any[] }) {
  if (patients.length === 0) return <EmptyState text="No patients enrolled yet" />;

  return (
    <div className="bg-card rounded-xl border border-border overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-secondary">
          <tr>
            <th className="text-left px-4 py-3 text-muted-foreground font-medium text-xs">Patient ID</th>
            <th className="text-left px-4 py-3 text-muted-foreground font-medium text-xs">Due Date</th>
            <th className="text-left px-4 py-3 text-muted-foreground font-medium text-xs">Risk</th>
          </tr>
        </thead>
        <tbody>
          {patients.map(p => (
            <tr key={p.id} className="border-t border-border">
              <td className="px-4 py-3 font-medium text-foreground text-xs">{p.id.slice(0, 8)}...</td>
              <td className="px-4 py-3 text-muted-foreground text-xs">{p.due_date ? new Date(p.due_date).toLocaleDateString() : "N/A"}</td>
              <td className="px-4 py-3">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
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
    <div className="bg-card rounded-xl p-10 border border-border text-center">
      <Users className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
