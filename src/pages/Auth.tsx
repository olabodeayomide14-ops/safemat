import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/hooks/use-toast";
import { Heart, Mail, Lock, User, ArrowRight, Building2, Stethoscope, Phone, GraduationCap, FileText, Globe, Hash, Shield, Key, Eye, EyeOff } from "lucide-react";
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
  { id: "patient", label: "Patient", icon: Heart, description: "Expectant mother" },
  { id: "hospital", label: "Hospital", icon: Building2, description: "Hospital admin" },
  { id: "clinician", label: "Clinician/Midwife", icon: Stethoscope, description: "Healthcare provider" },
];

const LOGIN_ROLES: { id: RoleOption; label: string; icon: any; description: string }[] = [
  { id: "patient", label: "Patient", icon: Heart, description: "Expectant mother" },
  { id: "hospital", label: "Hospital", icon: Building2, description: "Admin or Doctor" },
  { id: "clinician", label: "Clinician/Midwife", icon: Stethoscope, description: "Healthcare provider" },
  { id: "operator", label: "Operator", icon: Shield, description: "Super-admin" },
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
  const [searchParams] = useSearchParams();
  const [isLogin, setIsLogin] = useState(!searchParams.get("signup"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [selectedRole, setSelectedRole] = useState<RoleOption>("patient");
  const [loading, setLoading] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const navigate = useNavigate();

  // Patient code
  const [patientCode, setPatientCode] = useState("");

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

    // Validate patient code for signup
    if (!isLogin && selectedRole === "patient") {
      if (!patientCode.trim()) {
        toast({ title: "Patient code required", description: "Enter the code provided by your doctor.", variant: "destructive" });
        return;
      }
      // Validate code exists and is unused
      const { data: codeData } = await supabase
        .from("patient_codes")
        .select("*")
        .eq("code", patientCode.trim().toUpperCase())
        .is("used_by", null)
        .single();

      if (!codeData) {
        toast({ title: "Invalid or expired code", description: "Please check with your doctor for a valid code.", variant: "destructive" });
        return;
      }

      if (new Date(codeData.expires_at) < new Date()) {
        toast({ title: "Code expired", description: "Ask your doctor for a new code.", variant: "destructive" });
        return;
      }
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

          // For patients - claim the code and create patient record
          if (selectedRole === "patient") {
            const { data: codeData } = await supabase
              .from("patient_codes")
              .select("*")
              .eq("code", patientCode.trim().toUpperCase())
              .is("used_by", null)
              .single();

            if (codeData) {
              // Create patient record linked to the hospital
              await supabase.from("patients").insert({
                user_id: signUpData.user.id,
                hospital_id: codeData.hospital_id,
                enrolled_by: codeData.created_by,
                onboarding_completed: false,
              });

              // Claim the code
              await supabase.from("patient_codes").update({
                used_by: signUpData.user.id,
                used_at: new Date().toISOString(),
              }).eq("id", codeData.id);
            }
          }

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
          patient: "Your account has been created. Complete your profile to get started.",
          hospital: "Your hospital registration is pending operator review.",
          clinician: "Your clinician/midwife application is pending verification. You'll be notified within 24 hours.",
        };

        toast({
          title: selectedRole === "patient" ? "Welcome to MatSafe! 💕" : "Registration submitted!",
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
    <div className="min-h-screen flex bg-background">
      {/* Left panel - branding (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 gradient-maternal relative items-center justify-center p-12">
        <div className="text-center text-primary-foreground max-w-md">
          <Heart className="w-16 h-16 mx-auto mb-6 opacity-90" />
          <h2 className="text-4xl font-display font-bold mb-4">
            Every Mother Deserves to Survive
          </h2>
          <p className="text-lg opacity-90 leading-relaxed">
            MatSafe connects expectant mothers with verified clinicians, AI-powered risk detection, and real-time monitoring.
          </p>
          <div className="mt-8 flex items-center justify-center gap-6 text-sm opacity-80">
            <div className="text-center">
              <p className="text-2xl font-bold">7.2M</p>
              <p>Births/year</p>
            </div>
            <div className="w-px h-10 bg-primary-foreground/30" />
            <div className="text-center">
              <p className="text-2xl font-bold">HIPAA</p>
              <p>Compliant</p>
            </div>
            <div className="w-px h-10 bg-primary-foreground/30" />
            <div className="text-center">
              <p className="text-2xl font-bold">24/7</p>
              <p>Support</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel - form */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-lg"
        >
          {/* Mobile logo */}
          <div className="text-center mb-6 lg:hidden">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl gradient-maternal mb-3">
              <Heart className="w-7 h-7 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-display font-bold text-foreground">MatSafe</h1>
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-display font-bold text-foreground">
              {isLogin ? "Welcome back" : "Create your account"}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {isLogin ? "Sign in to continue to your dashboard" : "Join the maternal care platform"}
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-5">
            {/* Role Selection */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Select your role</Label>
              <div className={`grid gap-2 ${isLogin ? "grid-cols-4" : "grid-cols-3"}`}>
                {(isLogin ? LOGIN_ROLES : SIGNUP_ROLES).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedRole(id)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                      selectedRole === id
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border bg-card text-muted-foreground hover:border-primary/30"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-xs font-semibold">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Patient Code - Patient Signup Only */}
            {!isLogin && selectedRole === "patient" && (
              <div className="space-y-2">
                <Label htmlFor="patientCode" className="flex items-center gap-2">
                  <Key className="h-3.5 w-3.5 text-primary" />
                  Doctor's Code <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="patientCode"
                  placeholder="e.g. MAT-ABC123"
                  value={patientCode}
                  onChange={(e) => setPatientCode(e.target.value.toUpperCase())}
                  className="font-mono uppercase tracking-wider"
                  required
                />
                <p className="text-[11px] text-muted-foreground">Enter the code your doctor gave you to register.</p>
              </div>
            )}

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

            {/* Hospital Fields */}
            {!isLogin && selectedRole === "hospital" && (
              <div className="space-y-3 pt-3 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Hospital Details</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Hospital Name *</Label>
                    <Input value={hospitalName} onChange={e => setHospitalName(e.target.value)} placeholder="Hospital name" className="mt-1" required />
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
                    <Input value={hospitalRegNumber} onChange={e => setHospitalRegNumber(e.target.value)} placeholder="REG-XXXXX" className="mt-1" required />
                  </div>
                  <div>
                    <Label>License Number *</Label>
                    <Input value={hospitalLicense} onChange={e => setHospitalLicense(e.target.value)} placeholder="License number" className="mt-1" required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Phone *</Label>
                    <Input value={hospitalPhone} onChange={e => setHospitalPhone(e.target.value)} placeholder="+234 ..." className="mt-1" required />
                  </div>
                  <div>
                    <Label>Email *</Label>
                    <Input type="email" value={hospitalEmail} onChange={e => setHospitalEmail(e.target.value)} placeholder="admin@hospital.com" className="mt-1" required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Website</Label>
                    <Input value={hospitalWebsite} onChange={e => setHospitalWebsite(e.target.value)} placeholder="https://..." className="mt-1" />
                  </div>
                  <div>
                    <Label>Beds</Label>
                    <Input type="number" value={hospitalBeds} onChange={e => setHospitalBeds(e.target.value)} placeholder="200" className="mt-1" />
                  </div>
                </div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pt-2">Contact Person</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Name *</Label>
                    <Input value={hospitalContactName} onChange={e => setHospitalContactName(e.target.value)} placeholder="Full name" className="mt-1" required />
                  </div>
                  <div>
                    <Label>Phone *</Label>
                    <Input value={hospitalContactPhone} onChange={e => setHospitalContactPhone(e.target.value)} placeholder="+234 ..." className="mt-1" required />
                  </div>
                </div>
              </div>
            )}

            {/* Clinician Fields */}
            {!isLogin && selectedRole === "clinician" && (
              <div className="space-y-3 pt-3 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Professional Information (Clinician/Midwife)</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>License Number *</Label>
                    <Input value={clinicianLicense} onChange={e => setClinicianLicense(e.target.value)} placeholder="License number" className="mt-1" required />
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
                    <Label>Experience (years)</Label>
                    <Input type="number" value={clinicianExperience} onChange={e => setClinicianExperience(e.target.value)} placeholder="5" className="mt-1" />
                  </div>
                  <div>
                    <Label>HIPAA Cert ID</Label>
                    <Input value={clinicianHipaa} onChange={e => setClinicianHipaa(e.target.value)} placeholder="Cert ID" className="mt-1" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Medical School</Label>
                    <Input value={clinicianSchool} onChange={e => setClinicianSchool(e.target.value)} placeholder="Institution" className="mt-1" />
                  </div>
                  <div>
                    <Label>Graduation Year</Label>
                    <Input type="number" value={clinicianGradYear} onChange={e => setClinicianGradYear(e.target.value)} placeholder="2018" className="mt-1" />
                  </div>
                </div>
                <div>
                  <Label>Hospital Affiliation</Label>
                  <Input value={clinicianAffiliation} onChange={e => setClinicianAffiliation(e.target.value)} placeholder="Current hospital" className="mt-1" />
                </div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pt-2">Hospital Superior (verification)</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Name *</Label>
                    <Input value={superiorName} onChange={e => setSuperiorName(e.target.value)} placeholder="Dr. ..." className="mt-1" required />
                  </div>
                  <div>
                    <Label>Phone *</Label>
                    <Input value={superiorPhone} onChange={e => setSuperiorPhone(e.target.value)} placeholder="+234 ..." className="mt-1" required />
                  </div>
                </div>
                <div>
                  <Label>Email</Label>
                  <Input type="email" value={superiorEmail} onChange={e => setSuperiorEmail(e.target.value)} placeholder="superior@hospital.com" className="mt-1" />
                </div>
                <div>
                  <Label>Bio</Label>
                  <Textarea value={clinicianBio} onChange={e => setClinicianBio(e.target.value)} placeholder="Brief professional background..." className="mt-1" rows={2} />
                </div>
              </div>
            )}

            {/* Terms */}
            {needsTerms && (
              <div className="space-y-3 pt-3 border-t border-border">
                <button type="button" onClick={() => setShowTerms(!showTerms)} className="text-xs text-primary hover:underline font-medium">
                  {showTerms ? "Hide" : "Read"} Terms & Conditions
                </button>
                <AnimatePresence>
                  {showTerms && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="bg-secondary rounded-xl p-4 text-xs text-muted-foreground whitespace-pre-line max-h-48 overflow-y-auto">{TERMS_TEXT}</div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className="flex items-start gap-2">
                  <Checkbox id="terms" checked={termsAccepted} onCheckedChange={(c) => setTermsAccepted(c === true)} />
                  <label htmlFor="terms" className="text-xs text-muted-foreground leading-tight cursor-pointer">
                    I agree to the Terms & Conditions, Privacy Policy, and HIPAA compliance requirements.
                  </label>
                </div>
              </div>
            )}

            {/* Email & Password */}
            <div className="space-y-4 pt-2">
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
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10"
                    required
                    minLength={6}
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-3 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              {isLogin && (
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => { setShowForgotPassword(true); setForgotEmail(email); }}
                    className="text-xs text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </div>

            <Button
              type="submit"
              className="w-full h-12 gradient-maternal text-primary-foreground hover:opacity-90 transition-opacity text-base rounded-xl"
              disabled={loading || (needsTerms && !termsAccepted)}
            >
              {loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => { setIsLogin(!isLogin); setTermsAccepted(false); setShowTerms(false); setSelectedRole("patient"); }}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {isLogin ? (
                <>Don't have an account? <span className="text-primary font-semibold">Sign up</span></>
              ) : (
                <>Already have an account? <span className="text-primary font-semibold">Sign in</span></>
              )}
            </button>
          </div>
        </motion.div>

        {/* Forgot Password Modal */}
        <AnimatePresence>
          {showForgotPassword && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6"
              onClick={() => setShowForgotPassword(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-card rounded-2xl p-6 w-full max-w-sm shadow-xl"
                onClick={e => e.stopPropagation()}
              >
                <h3 className="text-lg font-display font-bold text-foreground mb-1">Reset Password</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Enter your email and we'll send you a link to reset your password.
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!forgotEmail.trim()) return;
                    setForgotLoading(true);
                    try {
                      const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail.trim(), {
                        redirectTo: `${window.location.origin}/reset-password`,
                      });
                      if (error) throw error;
                      toast({ title: "Reset link sent!", description: "Check your email inbox." });
                      setShowForgotPassword(false);
                    } catch (err: any) {
                      toast({ title: "Error", description: err.message, variant: "destructive" });
                    } finally {
                      setForgotLoading(false);
                    }
                  }}
                  className="space-y-4"
                >
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="your@email.com"
                      value={forgotEmail}
                      onChange={e => setForgotEmail(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => setShowForgotPassword(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={forgotLoading} className="flex-1 gradient-maternal text-primary-foreground">
                      {forgotLoading ? "Sending..." : "Send Link"}
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
