import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import {
  Shield, Building2, Users, Activity, LogOut,
  CheckCircle, XCircle, Clock, BarChart3, ChevronRight,
} from "lucide-react";
import { motion } from "framer-motion";

export default function OperatorDashboard() {
  const { signOut } = useAuth();
  const [activeSection, setActiveSection] = useState<"overview" | "hospitals" | "users">("overview");
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalHospitals: 0, pendingApprovals: 0, totalPatients: 0, totalClinicians: 0 });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [hospitalsRes, patientsRes, rolesRes, profilesRes] = await Promise.all([
      supabase.from("hospitals").select("*").order("created_at", { ascending: false }),
      supabase.from("patients").select("id, risk_level", { count: "exact" }),
      supabase.from("user_roles").select("*"),
      supabase.from("profiles").select("*"),
    ]);

    const allHospitals = hospitalsRes.data || [];
    const allRoles = rolesRes.data || [];
    const allProfiles = profilesRes.data || [];

    setHospitals(allHospitals);

    // Build user list with roles
    const userList = allProfiles.map(p => ({
      ...p,
      roles: allRoles.filter(r => r.user_id === p.user_id).map(r => r.role),
    }));
    setUsers(userList);

    setStats({
      totalHospitals: allHospitals.filter(h => h.approval_status === "approved").length,
      pendingApprovals: allHospitals.filter(h => h.approval_status === "pending").length,
      totalPatients: patientsRes.count || 0,
      totalClinicians: allRoles.filter(r => r.role === "clinician").length,
    });
  };

  const handleApproval = async (hospitalId: string, approve: boolean) => {
    await supabase.from("hospitals").update({
      approval_status: approve ? "approved" : "rejected",
      approved_at: new Date().toISOString(),
    }).eq("id", hospitalId);

    toast({ title: approve ? "Hospital approved ✓" : "Hospital rejected" });
    fetchData();
  };

  const statusBadge = (status: string) => {
    const styles = {
      pending: "bg-maternal-amber-light text-maternal-amber",
      approved: "bg-maternal-green-light text-accent",
      rejected: "bg-destructive/10 text-destructive",
    };
    return styles[status as keyof typeof styles] || styles.pending;
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-maternal-purple flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-display font-bold text-foreground">Maternal Operator</h1>
              <p className="text-xs text-muted-foreground">Platform Super-Admin</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={signOut}>
            <LogOut className="h-4 w-4 mr-2" /> Sign Out
          </Button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        {/* Nav */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {[
            { id: "overview" as const, icon: BarChart3, label: "Overview" },
            { id: "hospitals" as const, icon: Building2, label: "Hospitals" },
            { id: "users" as const, icon: Users, label: "Users" },
          ].map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setActiveSection(id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                activeSection === id
                  ? "bg-maternal-purple text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-muted"
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        {activeSection === "overview" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <StatCard label="Active Hospitals" value={stats.totalHospitals} icon={Building2} color="text-accent" />
              <StatCard label="Pending Approvals" value={stats.pendingApprovals} icon={Clock} color="text-maternal-amber" />
              <StatCard label="Total Patients" value={stats.totalPatients} icon={Users} color="text-primary" />
              <StatCard label="Clinicians" value={stats.totalClinicians} icon={Activity} color="text-maternal-purple" />
            </div>

            {/* Pending Approvals */}
            <h3 className="text-lg font-semibold text-foreground mb-4">Pending Hospital Approvals</h3>
            {hospitals.filter(h => h.approval_status === "pending").length === 0 ? (
              <div className="bg-card rounded-xl p-8 border border-border text-center">
                <CheckCircle className="h-8 w-8 text-accent mx-auto mb-2" />
                <p className="text-muted-foreground text-sm">No pending approvals</p>
              </div>
            ) : (
              <div className="space-y-3">
                {hospitals.filter(h => h.approval_status === "pending").map(h => (
                  <div key={h.id} className="bg-card rounded-xl p-4 border border-border flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-maternal-amber-light flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-maternal-amber" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{h.name}</p>
                        <p className="text-xs text-muted-foreground">{h.address || "No address"}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleApproval(h.id, true)} className="gradient-maternal-green text-primary-foreground">
                        <CheckCircle className="h-4 w-4 mr-1" /> Approve
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleApproval(h.id, false)} className="border-destructive text-destructive">
                        <XCircle className="h-4 w-4 mr-1" /> Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeSection === "hospitals" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3 className="text-lg font-semibold text-foreground mb-4">All Hospitals</h3>
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-secondary">
                  <tr>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Name</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Address</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Status</th>
                    <th className="text-left px-4 py-3 text-muted-foreground font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {hospitals.map(h => (
                    <tr key={h.id} className="border-t border-border">
                      <td className="px-4 py-3 font-medium text-foreground">{h.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{h.address || "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadge(h.approval_status)}`}>
                          {h.approval_status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {h.approval_status === "pending" && (
                          <div className="flex gap-1">
                            <Button size="sm" variant="ghost" onClick={() => handleApproval(h.id, true)} className="text-accent h-7 px-2">
                              Approve
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => handleApproval(h.id, false)} className="text-destructive h-7 px-2">
                              Reject
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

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
                  {users.map(u => (
                    <tr key={u.id} className="border-t border-border">
                      <td className="px-4 py-3 font-medium text-foreground">{u.full_name || "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {u.roles.map((r: string) => (
                            <span key={r} className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-maternal-purple-light text-maternal-purple">
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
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
    <div className="bg-card rounded-xl p-5 border border-border">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className={`h-5 w-5 ${color}`} />
      </div>
      <p className="text-3xl font-bold text-foreground">{value}</p>
    </div>
  );
}
