import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/hooks/use-toast";
import { Heart, Mail, Lock, User, ArrowRight, Building2, Stethoscope, Phone, GraduationCap, FileText, Globe, Hash, Shield } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type RoleOption = "patient" | "hospital" | "clinician" | "operator";

const SIGNUP_ROLES: { id: RoleOption; label: string; icon: any; description: string }[] = [
  { id: "patient", label: "Patient", icon: Heart, description: "Pregnant mother seeking care" },
  { id: "hospital", label: "Hospital Admin", icon: Building2, description: "Hospital management" },
  { id: "clinician", label: "Clinician", icon: Stethoscope, description: "Healthcare provider" },
];

const LOGIN_ROLES: { id: RoleOption; label: string; icon: any; description: string }[] = [
  { id: "patient", label: "Patient", icon: Heart, description: "Pregnant mother seeking care" },
  { id: "hospital", label: "Hospital Admin", icon: Building2, description: "Hospital management" },
  { id: "clinician", label: "Clinician", icon: Stethoscope, description: "Healthcare provider" },
  { id: "operator", label: "Operator", icon: Shield, description: "Platform super-admin" },
];

const TERMS_TEXT = `By registering on Maternal (MatSafe), you agree to:

1. DATA USAGE — All data collected will be used exclusively for maternal healthcare purposes in compliance with applicable health data protection laws.

2. HIPAA COMPLIANCE — All parties agree to maintain strict HIPAA compliance in handling patient health information (PHI).

3. SERVICE COMMITMENT — Hospitals and clinicians commit to maintaining quality standards and timely response to patient needs.

4. CONFIDENTIALITY — All patient information, communications, and health records are strictly confidential.

5. LIABILITY — MatSafe acts as a platform facilitator and is not liable for medical decisions made by healthcare providers.

6. TERMINATION — MatSafe reserves the right to suspend or terminate accounts that violate these terms or endanger patient safety.

7. COLLABORATION — By registering, hospitals and clinicians enter a long-term collaborative agreement with MatSafe to improve maternal healthcare outcomes.`;

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [selectedRole, setSelectedRole] = useState<RoleOption>("patient");
  const [loading, setLoading] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const navigate = useNavigate();

  // Hospital fields
  const [hospitalName, setHospitalName] = useState("");
  const [hospitalAddress, setHospitalAddress] = useState("");
  const [hospitalPhone, setHospitalPhone] = useState("");
  const [hospitalEmail, setHospitalEmail] = useState("");
  const [hospitalRegNumber, setHospitalRegNumber] = useState("");
  const [hospitalLicense, setHospitalLicense] = useState("");
  const [hospitalWebsite, setHospitalWebsite] = useState("");
  const [hospitalContactName, setHospitalContactName] = useState("");
  const [hospitalContactPhone, setHospitalContactPhone] = useState("");
  const [hospitalType, setHospitalType] = useState("general");
  const [hospitalBeds, setHospitalBeds] = useState("");

  // Clinician fields
  const [clinicianLicense, setClinicianLicense] = useState("");
  const [clinicianSpecialization, setClinicianSpecialization] = useState("");
  const [clinicianExperience, setClinicianExperience] = useState("");
  const [clinicianSchool, setClinicianSchool] = useState("");
  const [clinicianGradYear, setClinicianGradYear] = useState("");
  const [clinicianHipaa, setClinicianHipaa] = useState("");
  const [clinicianAffiliation, setClinicianAffiliation] = useState("");
  const [superiorName, setSuperiorName] = useState("");
  const [superiorPhone, setSuperiorPhone] = useState("");
  const [superiorEmail, setSuperiorEmail] = useState("");
  const [clinicianBio, setClinicianBio] = useState("");

  const needsTerms = !isLogin && (selectedRole === "hospital" || selectedRole === "clinician");

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (needsTerms && !termsAccepted) {
      toast({ title: "Please accept the Terms & Conditions", variant: "destructive" });
      return;
    }
    if (!isLogin && selectedRole === "operator") {
      toast({ title: "Operator accounts cannot be created via signup", variant: "destructive" });
      return;
    }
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

        if (signUpData.user) {
          const roleMap: Record<string, string> = {
            patient: "patient",
            hospital: "hospital_primary_admin",
            clinician: "clinician",
          };

          // Assign role
          await supabase.from("user_roles").insert({
            user_id: signUpData.user.id,
            role: roleMap[selectedRole] as any,
          });

          // Hospital registration
          if (selectedRole === "hospital") {
            const { data: hospitalData } = await supabase.from("hospitals").insert({
              name: hospitalName,
              address: hospitalAddress,
              phone: hospitalPhone,
              email: hospitalEmail,
              registration_number: hospitalRegNumber,
              license_number: hospitalLicense,
              website: hospitalWebsite || null,
              contact_person_name: hospitalContactName,
              contact_person_phone: hospitalContactPhone,
              hospital_type: hospitalType,
              num_beds: hospitalBeds ? parseInt(hospitalBeds) : null,
              submitted_by: signUpData.user.id,
              approval_status: "pending",
              terms_accepted: true,
              terms_accepted_at: new Date().toISOString(),
            } as any).select().single();

            if (hospitalData) {
              await supabase.from("hospital_admins").insert({
                user_id: signUpData.user.id,
                hospital_id: hospitalData.id,
                admin_type: "primary",
              });
            }
          }

          // Clinician registration
          if (selectedRole === "clinician") {
            await supabase.from("clinician_profiles").insert({
              user_id: signUpData.user.id,
              license_number: clinicianLicense,
              specialization: clinicianSpecialization,
              years_experience: clinicianExperience ? parseInt(clinicianExperience) : 0,
              medical_school: clinicianSchool || null,
              graduation_year: clinicianGradYear ? parseInt(clinicianGradYear) : null,
              hipaa_certification: clinicianHipaa || null,
              hospital_affiliation: clinicianAffiliation || null,
              hospital_superior_name: superiorName,
              hospital_superior_phone: superiorPhone,
              hospital_superior_email: superiorEmail || null,
              bio: clinicianBio || null,
              approval_status: "pending",
              terms_accepted: true,
              terms_accepted_at: new Date().toISOString(),
            } as any);
          }
        }

        const messages: Record<string, string> = {
          patient: "Please check your email to verify your account.",
          hospital: "Your hospital registration is pending review. You'll be notified within 24 hours.",
          clinician: "Your application is pending verification. You'll be reviewed within 24 hours and notified via email.",
        };

        toast({
          title: selectedRole === "patient" ? "Account created!" : "Registration submitted!",
          description: messages[selectedRole],
        });
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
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
            {/* Role Selection - Both Login & Signup */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold">I am a...</Label>
              <div className={`grid gap-2 ${isLogin ? 'grid-cols-4' : 'grid-cols-3'}`}>
                {(isLogin ? LOGIN_ROLES : SIGNUP_ROLES).map(({ id, label, icon: Icon, description }) => (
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
                    <span className={`text-[10px] leading-tight ${selectedRole === id ? "opacity-80" : "text-muted-foreground"}`}>
                      {description}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Full Name - Signup only */}
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input id="name" placeholder="Your full name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="pl-10" required />
                </div>
              </div>
            )}

            {/* ===== HOSPITAL REGISTRATION FIELDS ===== */}
            {!isLogin && selectedRole === "hospital" && (
              <div className="space-y-3 pt-2 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Hospital Details</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Hospital Name *</Label>
                    <div className="relative mt-1">
                      <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input value={hospitalName} onChange={e => setHospitalName(e.target.value)} placeholder="Hospital name" className="pl-10" required />
                    </div>
                  </div>
                  <div>
                    <Label>Type</Label>
                    <Select value={hospitalType} onValueChange={setHospitalType}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">General</SelectItem>
                        <SelectItem value="maternity">Maternity</SelectItem>
                        <SelectItem value="teaching">Teaching</SelectItem>
                        <SelectItem value="private">Private</SelectItem>
                        <SelectItem value="public">Public</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Address *</Label>
                  <Input value={hospitalAddress} onChange={e => setHospitalAddress(e.target.value)} placeholder="Full address" className="mt-1" required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Registration Number *</Label>
                    <div className="relative mt-1">
                      <Hash className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input value={hospitalRegNumber} onChange={e => setHospitalRegNumber(e.target.value)} placeholder="REG-XXXXX" className="pl-10" required />
                    </div>
                  </div>
                  <div>
                    <Label>License Number *</Label>
                    <div className="relative mt-1">
                      <FileText className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input value={hospitalLicense} onChange={e => setHospitalLicense(e.target.value)} placeholder="License #" className="pl-10" required />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Hospital Phone *</Label>
                    <div className="relative mt-1">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input value={hospitalPhone} onChange={e => setHospitalPhone(e.target.value)} placeholder="+1 (555) ..." className="pl-10" required />
                    </div>
                  </div>
                  <div>
                    <Label>Hospital Email *</Label>
                    <div className="relative mt-1">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input type="email" value={hospitalEmail} onChange={e => setHospitalEmail(e.target.value)} placeholder="admin@hospital.com" className="pl-10" required />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Website</Label>
                    <div className="relative mt-1">
                      <Globe className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input value={hospitalWebsite} onChange={e => setHospitalWebsite(e.target.value)} placeholder="https://..." className="pl-10" />
                    </div>
                  </div>
                  <div>
                    <Label>Number of Beds</Label>
                    <Input type="number" value={hospitalBeds} onChange={e => setHospitalBeds(e.target.value)} placeholder="e.g. 200" className="mt-1" />
                  </div>
                </div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pt-2">Contact Person</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Contact Name *</Label>
                    <Input value={hospitalContactName} onChange={e => setHospitalContactName(e.target.value)} placeholder="Full name" className="mt-1" required />
                  </div>
                  <div>
                    <Label>Contact Phone *</Label>
                    <div className="relative mt-1">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input value={hospitalContactPhone} onChange={e => setHospitalContactPhone(e.target.value)} placeholder="+1 ..." className="pl-10" required />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ===== CLINICIAN REGISTRATION FIELDS ===== */}
            {!isLogin && selectedRole === "clinician" && (
              <div className="space-y-3 pt-2 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Professional Information (HIPAA Verification)</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Medical License # *</Label>
                    <div className="relative mt-1">
                      <FileText className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input value={clinicianLicense} onChange={e => setClinicianLicense(e.target.value)} placeholder="License number" className="pl-10" required />
                    </div>
                  </div>
                  <div>
                    <Label>Specialization *</Label>
                    <Select value={clinicianSpecialization} onValueChange={setClinicianSpecialization}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Select..." /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="obstetrics">Obstetrics</SelectItem>
                        <SelectItem value="gynecology">Gynecology</SelectItem>
                        <SelectItem value="ob-gyn">OB-GYN</SelectItem>
                        <SelectItem value="midwifery">Midwifery</SelectItem>
                        <SelectItem value="neonatology">Neonatology</SelectItem>
                        <SelectItem value="maternal-fetal-medicine">Maternal-Fetal Medicine</SelectItem>
                        <SelectItem value="general-practice">General Practice</SelectItem>
                        <SelectItem value="nursing">Nursing</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Years of Experience</Label>
                    <Input type="number" value={clinicianExperience} onChange={e => setClinicianExperience(e.target.value)} placeholder="e.g. 5" className="mt-1" />
                  </div>
                  <div>
                    <Label>HIPAA Certification ID</Label>
                    <Input value={clinicianHipaa} onChange={e => setClinicianHipaa(e.target.value)} placeholder="Certification ID" className="mt-1" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Medical School</Label>
                    <div className="relative mt-1">
                      <GraduationCap className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input value={clinicianSchool} onChange={e => setClinicianSchool(e.target.value)} placeholder="Institution" className="pl-10" />
                    </div>
                  </div>
                  <div>
                    <Label>Graduation Year</Label>
                    <Input type="number" value={clinicianGradYear} onChange={e => setClinicianGradYear(e.target.value)} placeholder="e.g. 2018" className="mt-1" />
                  </div>
                </div>
                <div>
                  <Label>Hospital Affiliation</Label>
                  <Input value={clinicianAffiliation} onChange={e => setClinicianAffiliation(e.target.value)} placeholder="Current hospital or clinic" className="mt-1" />
                </div>

                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pt-2">Hospital Superior (for verification)</p>
                <p className="text-[11px] text-muted-foreground">We will contact your direct hospital superior to verify your credentials.</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Superior's Full Name *</Label>
                    <Input value={superiorName} onChange={e => setSuperiorName(e.target.value)} placeholder="Dr. ..." className="mt-1" required />
                  </div>
                  <div>
                    <Label>Superior's Phone *</Label>
                    <div className="relative mt-1">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input value={superiorPhone} onChange={e => setSuperiorPhone(e.target.value)} placeholder="+1 ..." className="pl-10" required />
                    </div>
                  </div>
                </div>
                <div>
                  <Label>Superior's Email</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input type="email" value={superiorEmail} onChange={e => setSuperiorEmail(e.target.value)} placeholder="superior@hospital.com" className="pl-10" />
                  </div>
                </div>
                <div>
                  <Label>Bio / Additional Notes</Label>
                  <Textarea value={clinicianBio} onChange={e => setClinicianBio(e.target.value)} placeholder="Brief professional background..." className="mt-1" rows={2} />
                </div>
              </div>
            )}

            {/* Terms & Conditions for Hospital/Clinician */}
            {needsTerms && (
              <div className="space-y-3 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowTerms(!showTerms)}
                  className="text-xs text-primary hover:underline font-medium"
                >
                  {showTerms ? "Hide" : "Read"} Terms & Conditions
                </button>
                <AnimatePresence>
                  {showTerms && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="bg-secondary rounded-xl p-4 text-xs text-muted-foreground whitespace-pre-line max-h-48 overflow-y-auto">
                        {TERMS_TEXT}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="terms"
                    checked={termsAccepted}
                    onCheckedChange={(checked) => setTermsAccepted(checked === true)}
                  />
                  <label htmlFor="terms" className="text-xs text-muted-foreground leading-tight cursor-pointer">
                    I agree to the Terms & Conditions, Privacy Policy, and HIPAA compliance requirements of Maternal (MatSafe).
                  </label>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10" required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10" required minLength={6} />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full gradient-maternal text-primary-foreground hover:opacity-90 transition-opacity"
              disabled={loading || (needsTerms && !termsAccepted)}
            >
              {loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </form>

          <div className="mt-4 text-center">
            <button
              onClick={() => { setIsLogin(!isLogin); setTermsAccepted(false); setShowTerms(false); setSelectedRole("patient"); }}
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
