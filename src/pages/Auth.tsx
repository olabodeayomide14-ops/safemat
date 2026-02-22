import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/hooks/use-toast";
import { Shield, Mail, Lock, User, ArrowRight, ArrowLeft, Building2, Stethoscope, Phone, Key, Eye, EyeOff, Heart, LogIn, UserPlus } from "lucide-react";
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
type AuthStep = "choose" | "role" | "form";

const SIGNUP_ROLES: { id: RoleOption; label: string; icon: any; description: string }[] = [
  { id: "patient", label: "Patient", icon: Heart, description: "Expectant mother seeking care" },
  { id: "hospital", label: "Hospital", icon: Building2, description: "Register your facility" },
  { id: "clinician", label: "Clinician / Midwife", icon: Stethoscope, description: "Healthcare provider" },
];

const LOGIN_ROLES: { id: RoleOption; label: string; icon: any; description: string }[] = [
  { id: "patient", label: "Patient", icon: Heart, description: "Expectant mother" },
  { id: "hospital", label: "Hospital", icon: Building2, description: "Admin or Doctor" },
  { id: "clinician", label: "Clinician / Midwife", icon: Stethoscope, description: "Healthcare provider" },
];

const TERMS_TEXT = `By registering on SafeMaternal, you agree to:

1. DATA USAGE — All data collected will be used exclusively for maternal healthcare purposes in compliance with applicable health data protection laws.

2. HIPAA COMPLIANCE — All parties agree to maintain strict HIPAA compliance in handling patient health information (PHI).

3. SERVICE COMMITMENT — Hospitals and clinicians commit to maintaining quality standards and timely response to patient needs.

4. CONFIDENTIALITY — All patient information, communications, and health records are strictly confidential.

5. LIABILITY — SafeMaternal acts as a platform facilitator and is not liable for medical decisions made by healthcare providers.

6. TERMINATION — SafeMaternal reserves the right to suspend or terminate accounts that violate these terms or endanger patient safety.

7. COLLABORATION — By registering, hospitals and clinicians enter a long-term collaborative agreement with SafeMaternal to improve maternal healthcare outcomes.`;

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const isSignupParam = !!searchParams.get("signup");
  const isOperatorParam = searchParams.get("role") === "operator";

  const [isLogin, setIsLogin] = useState(!isSignupParam);
  const [step, setStep] = useState<AuthStep>(isOperatorParam ? "form" : "choose");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [selectedRole, setSelectedRole] = useState<RoleOption>(isOperatorParam ? "operator" : "patient");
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

  const handleChoose = (loginMode: boolean) => {
    setIsLogin(loginMode);
    if (loginMode) {
      // Login goes to role selection
      setStep("role");
    } else {
      // Signup goes to role selection
      setStep("role");
    }
  };

  const handleRoleSelect = (role: RoleOption) => {
    setSelectedRole(role);
    setStep("form");
  };

  const handleBack = () => {
    if (step === "form" && !isOperatorParam) {
      setStep("role");
    } else if (step === "role") {
      setStep("choose");
    }
  };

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
      const { data: codeData, error: codeError } = await supabase
        .from("patient_codes")
        .select("*")
        .eq("code", patientCode.trim().toUpperCase())
        .is("used_by", null)
        .maybeSingle();

      if (!codeData || codeError) {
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
        const { data: loginData, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;

        // Validate user role matches the selected login role
        if (loginData.user) {
          const { data: roles } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", loginData.user.id);

          const userRoles = (roles || []).map(r => r.role);
          const roleMap: Record<RoleOption, string[]> = {
            patient: ["patient"],
            hospital: ["hospital_primary_admin", "hospital_secondary_admin"],
            clinician: ["clinician"],
            operator: ["operator"],
          };

          const expectedRoles = roleMap[selectedRole];
          const hasCorrectRole = userRoles.some(r => expectedRoles.includes(r));

          if (!hasCorrectRole) {
            await supabase.auth.signOut();
            const roleLabel = selectedRole === "hospital" ? "Hospital Admin/Doctor" : selectedRole === "clinician" ? "Clinician/Midwife" : selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1);
            toast({
              title: "Wrong account type",
              description: `This account is not registered as ${roleLabel}. Please select the correct role to login.`,
              variant: "destructive",
            });
            setLoading(false);
            return;
          }
        }

        toast({ title: "Welcome back!" });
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

          await supabase.from("user_roles").insert({
            user_id: signUpData.user.id,
            role: roleMap[selectedRole] as any,
          });

          if (selectedRole === "patient") {
            const { data: codeData } = await supabase
              .from("patient_codes")
              .select("*")
              .eq("code", patientCode.trim().toUpperCase())
              .is("used_by", null)
              .maybeSingle();

            if (codeData) {
              await supabase.from("patients").insert({
                user_id: signUpData.user.id,
                hospital_id: codeData.hospital_id,
                enrolled_by: codeData.created_by,
                onboarding_completed: false,
              });

              await supabase.from("patient_codes").update({
                used_by: signUpData.user.id,
                used_at: new Date().toISOString(),
              }).eq("id", codeData.id);
            }
          }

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
          title: selectedRole === "patient" ? "Welcome to SafeMaternal!" : "Registration submitted!",
          description: messages[selectedRole],
        });
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // ──── SCREEN 1: Choose Login or Create Account ────
  const renderChooseScreen = () => (
    <motion.div
      key="choose"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full max-w-md mx-auto"
    >
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl gradient-maternal mb-4">
          <Shield className="w-7 h-7 text-primary-foreground" />
        </div>
        <h1 className="text-3xl font-display font-bold text-foreground tracking-tight">
          Safe<span className="text-primary">Maternal</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-2">Secure Maternal Healthcare Platform</p>
      </div>

      <div className="space-y-3">
        <button
          onClick={() => handleChoose(true)}
          className="w-full flex items-center gap-4 p-5 rounded-lg border border-border bg-card hover:border-primary/40 hover:shadow-maternal transition-all group text-left"
        >
          <div className="w-12 h-12 rounded-lg bg-primary/8 flex items-center justify-center group-hover:bg-primary/12 transition-colors">
            <LogIn className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-foreground">Login</p>
            <p className="text-xs text-muted-foreground">Sign in to your existing account</p>
          </div>
          <ArrowRight className="w-4 h-4 text-muted-foreground ml-auto group-hover:text-primary transition-colors" />
        </button>

        <button
          onClick={() => handleChoose(false)}
          className="w-full flex items-center gap-4 p-5 rounded-lg border border-border bg-card hover:border-primary/40 hover:shadow-maternal transition-all group text-left"
        >
          <div className="w-12 h-12 rounded-lg bg-accent/8 flex items-center justify-center group-hover:bg-accent/12 transition-colors">
            <UserPlus className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="font-semibold text-foreground">Create Account</p>
            <p className="text-xs text-muted-foreground">Register as patient, hospital, or clinician</p>
          </div>
          <ArrowRight className="w-4 h-4 text-muted-foreground ml-auto group-hover:text-accent transition-colors" />
        </button>
      </div>
    </motion.div>
  );

  // ──── SCREEN 2: Role Selection ────
  const renderRoleScreen = () => {
    const roles = isLogin ? LOGIN_ROLES : SIGNUP_ROLES;
    return (
      <motion.div
        key="role"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="w-full max-w-md mx-auto"
      >
        <button onClick={handleBack} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="mb-8">
          <h2 className="text-2xl font-display font-bold text-foreground">
            {isLogin ? "Select your role" : "I am registering as"}
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {isLogin ? "Choose your account type to continue" : "Select the role that describes you"}
          </p>
        </div>

        <div className="space-y-3">
          {roles.map(({ id, label, icon: Icon, description }) => (
            <button
              key={id}
              onClick={() => handleRoleSelect(id)}
              className="w-full flex items-center gap-4 p-5 rounded-lg border border-border bg-card hover:border-primary/40 hover:shadow-maternal transition-all group text-left"
            >
              <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                <Icon className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-foreground">{label}</p>
                <p className="text-xs text-muted-foreground">{description}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </button>
          ))}
        </div>
      </motion.div>
    );
  };

  // ──── SCREEN 3: Form ────
  const renderFormScreen = () => (
    <motion.div
      key="form"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full max-w-lg mx-auto"
    >
      {!isOperatorParam && (
        <button onClick={handleBack} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
      )}

      <div className="mb-6">
        <h2 className="text-2xl font-display font-bold text-foreground">
          {isLogin ? "Sign in" : "Create your account"}
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          {isLogin
            ? `Signing in as ${selectedRole === "operator" ? "Operator" : selectedRole === "hospital" ? "Hospital" : selectedRole === "clinician" ? "Clinician / Midwife" : "Patient"}`
            : `Registering as ${selectedRole === "hospital" ? "Hospital" : selectedRole === "clinician" ? "Clinician / Midwife" : "Patient"}`}
        </p>
      </div>

      <form onSubmit={handleAuth} className="space-y-5">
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
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Professional Information</p>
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
                  <div className="bg-secondary rounded-lg p-4 text-xs text-muted-foreground whitespace-pre-line max-h-48 overflow-y-auto">{TERMS_TEXT}</div>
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
          className="w-full h-12 gradient-maternal text-primary-foreground hover:opacity-90 transition-opacity text-base rounded-lg"
          disabled={loading || (needsTerms && !termsAccepted)}
        >
          {loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </form>
    </motion.div>
  );

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6">
      {/* Back to landing on choose screen */}
      {step === "choose" && (
        <div className="w-full max-w-md mb-4">
          <Link to="/" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to home
          </Link>
        </div>
      )}
      <AnimatePresence mode="wait">
        {step === "choose" && renderChooseScreen()}
        {step === "role" && renderRoleScreen()}
        {step === "form" && renderFormScreen()}
      </AnimatePresence>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {showForgotPassword && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/20 p-6"
            onClick={() => setShowForgotPassword(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card rounded-lg p-6 w-full max-w-sm shadow-xl border border-border"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="text-lg font-display font-bold text-foreground mb-1">Reset Password</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Enter your email and we'll send you a reset link.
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
  );
}
