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
} from "lucide-react";
import { motion } from "framer-motion";
import { ClinicianChat } from "@/components/clinician/ClinicianChat";

export default function HospitalDashboard() {
  const { user, signOut, userRole } = useAuth();
  const [activeSection, setActiveSection] = useState<"overview" | "doctors" | "patients" | "enroll" | "chat">(
    userRole === "hospital_secondary_admin" ? "patients" : "overview"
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

  const isPrimary = userRole === "hospital_primary_admin";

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
    }
  };

  const handleEnrollDoctor = async () => {
    if (!hospitalAdmin?.hospital_id || !enrollEmail || !enrollName || !enrollPassword) return;
    setEnrolling(true);

    try {
      // Create doctor account via Supabase auth
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: enrollEmail,
        password: enrollPassword,
        options: {
          data: { full_name: enrollName },
          emailRedirectTo: window.location.origin,
        },
      });

      if (signUpError) throw signUpError;
      if (!signUpData.user) throw new Error("Failed to create user");

      // Assign secondary admin role
      await supabase.from("user_roles").insert({
        user_id: signUpData.user.id,
        role: "hospital_secondary_admin" as any,
      });

      // Create hospital admin record
      await supabase.from("hospital_admins").insert({
        user_id: signUpData.user.id,
        hospital_id: hospitalAdmin.hospital_id,
        admin_type: "secondary",
      });

      toast({
        title: "Doctor enrolled ✓",
        description: `Login credentials sent to ${enrollEmail}`,
      });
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

  const handleEnrollPatient = async () => {
    if (!hospitalAdmin?.hospital_id || !enrollEmail || !enrollName || !enrollPassword) return;
    setEnrolling(true);

    try {
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: enrollEmail,
        password: enrollPassword,
        options: {
          data: { full_name: enrollName },
          emailRedirectTo: window.location.origin,
        },
      });

      if (signUpError) throw signUpError;
      if (!signUpData.user) throw new Error("Failed to create user");

      // Assign patient role
      await supabase.from("user_roles").insert({
        user_id: signUpData.user.id,
        role: "patient" as any,
      });

      // Create patient record
      await supabase.from("patients").insert({
        user_id: signUpData.user.id,
        hospital_id: hospitalAdmin.hospital_id,
        enrolled_by: user!.id,
        onboarding_completed: false,
      });

      toast({
        title: "Patient enrolled ✓",
        description: `Patient ${enrollName} has been registered.`,
      });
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

  // Chat view
  if (activeSection === "chat" && chatTargetId) {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="max-w-6xl mx-auto flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setActiveSection("patients")}>
              ← Back
            </Button>
            <h1 className="text-lg font-display font-bold text-foreground">
              Chat with {chatTargetName}
            </h1>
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
      {/* Top Bar */}
      <header className="bg-card border-b border-border px-6 py-4">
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
          <Button variant="outline" size="sm" onClick={signOut}>
            <LogOut className="h-4 w-4 mr-2" /> Sign Out
          </Button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        {/* Navigation */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {isPrimary && (
            <>
              <NavButton active={activeSection === "overview"} onClick={() => setActiveSection("overview")} icon={BarChart3} label="Overview" />
              <NavButton active={activeSection === "doctors"} onClick={() => setActiveSection("doctors")} icon={Stethoscope} label="Doctors" />
            </>
          )}
          <NavButton active={activeSection === "patients"} onClick={() => setActiveSection("patients")} icon={Users} label="Patients" />
          <NavButton active={activeSection === "enroll"} onClick={() => setActiveSection("enroll")} icon={UserPlus} label={isPrimary ? "Add Doctor" : "Enroll Patient"} />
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
                        <p className="text-xs text-muted-foreground">Secondary Admin</p>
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

        {/* Enroll */}
        {activeSection === "enroll" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-md">
            <div className="bg-card rounded-2xl p-6 border border-border">
              <h3 className="text-lg font-display font-bold text-foreground mb-4">
                {isPrimary ? "Add Doctor" : "Enroll Patient"}
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
                {isPrimary
                  ? "Create login credentials for a doctor to access the secondary admin portal."
                  : "Create an account for a new patient."}
              </p>
              <div className="space-y-4">
                <div>
                  <Label>Full Name</Label>
                  <Input
                    value={enrollName}
                    onChange={e => setEnrollName(e.target.value)}
                    placeholder="Full name"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={enrollEmail}
                    onChange={e => setEnrollEmail(e.target.value)}
                    placeholder="Email address"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Temporary Password</Label>
                  <Input
                    type="password"
                    value={enrollPassword}
                    onChange={e => setEnrollPassword(e.target.value)}
                    placeholder="Set a temporary password"
                    className="mt-1"
                    minLength={6}
                  />
                </div>
                <Button
                  onClick={isPrimary ? handleEnrollDoctor : handleEnrollPatient}
                  disabled={enrolling || !enrollEmail || !enrollName || !enrollPassword}
                  className="w-full gradient-maternal text-primary-foreground"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  {enrolling ? "Creating account..." : isPrimary ? "Create Doctor Account" : "Enroll Patient"}
                </Button>
              </div>
            </div>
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
              <td className="px-4 py-3 font-medium text-foreground text-xs">
                {p.id.slice(0, 8)}...
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {p.due_date ? new Date(p.due_date).toLocaleDateString() : "N/A"}
              </td>
              <td className="px-4 py-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                  p.risk_level === "high" ? "bg-destructive/10 text-destructive" :
                  p.risk_level === "medium" ? "bg-maternal-amber-light text-maternal-amber" :
                  "bg-maternal-green-light text-accent"
                }`}>
                  {p.risk_level}
                </span>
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
