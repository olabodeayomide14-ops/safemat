import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { Heart, Mail, Lock, User, ArrowRight, Building2, Stethoscope, Shield } from "lucide-react";
import { motion } from "framer-motion";

type RoleOption = "patient" | "hospital" | "clinician" | "operator";

const ROLES: { id: RoleOption; label: string; icon: any; description: string }[] = [
  { id: "patient", label: "Patient", icon: Heart, description: "Pregnant mother seeking care" },
  { id: "hospital", label: "Hospital Admin", icon: Building2, description: "Hospital management" },
  { id: "clinician", label: "Clinician", icon: Stethoscope, description: "Healthcare provider" },
  { id: "operator", label: "Operator", icon: Shield, description: "Platform super-admin" },
];

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [selectedRole, setSelectedRole] = useState<RoleOption>("patient");
  const [hospitalName, setHospitalName] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast({ title: "Welcome back! 💕" });
        navigate("/");
      } else {
        const { data: signUpData, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName, intended_role: selectedRole },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;

        // For non-patient roles, assign role immediately after signup
        if (signUpData.user && selectedRole !== "patient") {
          const roleMap: Record<string, string> = {
            hospital: "hospital_primary_admin",
            clinician: "clinician",
            operator: "operator",
          };

          // Assign role
          await supabase.from("user_roles").insert({
            user_id: signUpData.user.id,
            role: roleMap[selectedRole] as any,
          });

          // If hospital admin, create hospital and admin record
          if (selectedRole === "hospital") {
            const { data: hospitalData } = await supabase.from("hospitals").insert({
              name: hospitalName || "My Hospital",
              submitted_by: signUpData.user.id,
              approval_status: "pending",
            }).select().single();

            if (hospitalData) {
              await supabase.from("hospital_admins").insert({
                user_id: signUpData.user.id,
                hospital_id: hospitalData.id,
                admin_type: "primary",
              });
            }
          }
        }

        toast({
          title: "Account created!",
          description: "Please check your email to verify your account.",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl gradient-maternal mb-4">
            <Heart className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-display font-bold text-foreground">Maternal</h1>
          <p className="text-muted-foreground mt-2">
            {isLogin ? "Welcome back 💕" : "Begin your care journey"}
          </p>
        </div>

        <div className="bg-card rounded-2xl p-6 shadow-maternal border border-border">
          <form onSubmit={handleAuth} className="space-y-4">
            {/* Role Selection - Sign Up Only */}
            {!isLogin && (
              <div className="space-y-2">
                <Label className="text-sm font-semibold">I am a...</Label>
                <div className="grid grid-cols-2 gap-2">
                  {ROLES.map(({ id, label, icon: Icon, description }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedRole(id)}
                      className={`flex flex-col items-center gap-1 p-3 rounded-xl border text-center transition-all ${
                        selectedRole === id
                          ? "gradient-maternal text-primary-foreground border-transparent shadow-maternal"
                          : "bg-secondary text-secondary-foreground border-border hover:border-primary/50"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      <span className="text-xs font-semibold">{label}</span>
                      <span className={`text-[10px] ${selectedRole === id ? "opacity-80" : "text-muted-foreground"}`}>
                        {description}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="name"
                    placeholder="Your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            )}

            {/* Hospital name field for hospital admins */}
            {!isLogin && selectedRole === "hospital" && (
              <div className="space-y-2">
                <Label htmlFor="hospitalName">Hospital Name</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="hospitalName"
                    placeholder="Your hospital name"
                    value={hospitalName}
                    onChange={(e) => setHospitalName(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10"
                  required
                  minLength={6}
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full gradient-maternal text-primary-foreground hover:opacity-90 transition-opacity"
              disabled={loading}
            >
              {loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </form>

          <div className="mt-4 text-center">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-primary hover:underline"
            >
              {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </motion.div>
    </div>
  );
}
