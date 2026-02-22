import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { Heart, ArrowRight, ArrowLeft, Baby, Calendar, Phone, Droplets } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export default function Onboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({
    dueDate: "",
    lastPeriodDate: "",
    bloodType: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
  });

  const steps = [
    {
      title: "Welcome to SafeMaternal 💕",
      subtitle: "Let's set up your pregnancy profile so we can give you the best care possible.",
      icon: Heart,
    },
    {
      title: "When is your baby due?",
      subtitle: "This helps us track your pregnancy week by week.",
      icon: Baby,
    },
    {
      title: "Health Details",
      subtitle: "A few medical details for your safety.",
      icon: Droplets,
    },
    {
      title: "Emergency Contact",
      subtitle: "Someone we can reach in case of an emergency.",
      icon: Phone,
    },
  ];

  const handleComplete = async () => {
    if (!user) return;
    setLoading(true);

    try {
      // First check if patient record exists
      const { data: existingPatient } = await supabase
        .from("patients")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (existingPatient) {
        // Update existing patient record
        const { error: patientError } = await supabase.from("patients").update({
          due_date: data.dueDate || null,
          last_period_date: data.lastPeriodDate || null,
          blood_type: data.bloodType || null,
          emergency_contact_name: data.emergencyContactName || null,
          emergency_contact_phone: data.emergencyContactPhone || null,
          onboarding_completed: true,
        }).eq("user_id", user.id);
        if (patientError) throw patientError;
      } else {
        // Insert new patient record
        const { error: patientError } = await supabase.from("patients").insert({
          user_id: user.id,
          due_date: data.dueDate || null,
          last_period_date: data.lastPeriodDate || null,
          blood_type: data.bloodType || null,
          emergency_contact_name: data.emergencyContactName || null,
          emergency_contact_phone: data.emergencyContactPhone || null,
          onboarding_completed: true,
        });
        if (patientError) throw patientError;
      }

      toast({ title: "Profile complete! 🎉", description: "Welcome to SafeMaternal." });
      navigate("/dashboard");
    } catch (error: any) {
      console.error("Onboarding error:", error);
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    if (step === 1) return !!data.dueDate;
    return true;
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        {/* Progress */}
        <div className="flex gap-2 mb-8">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i <= step ? "gradient-maternal" : "bg-muted"
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-card rounded-2xl p-6 shadow-maternal border border-border"
          >
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-maternal-coral-light mb-4">
                {(() => {
                  const Icon = steps[step].icon;
                  return <Icon className="w-7 h-7 text-primary" />;
                })()}
              </div>
              <h2 className="text-2xl font-display font-bold text-foreground">
                {steps[step].title}
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">{steps[step].subtitle}</p>
            </div>

            {step === 0 && (
              <div className="text-center space-y-4">
                <p className="text-sm text-muted-foreground">
                  We'll ask you a few quick questions to personalize your experience.
                  This takes less than 2 minutes.
                </p>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="dueDate" className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" />
                    Expected Due Date
                  </Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={data.dueDate}
                    onChange={(e) => setData({ ...data, dueDate: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lmp">Last Period Date (optional)</Label>
                  <Input
                    id="lmp"
                    type="date"
                    value={data.lastPeriodDate}
                    onChange={(e) => setData({ ...data, lastPeriodDate: e.target.value })}
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <Label>Blood Type</Label>
                <div className="grid grid-cols-4 gap-2">
                  {BLOOD_TYPES.map((bt) => (
                    <button
                      key={bt}
                      onClick={() => setData({ ...data, bloodType: bt })}
                      className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
                        data.bloodType === bt
                          ? "gradient-maternal text-primary-foreground border-transparent"
                          : "bg-secondary text-secondary-foreground border-border hover:border-primary"
                      }`}
                    >
                      {bt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="ecName">Contact Name</Label>
                  <Input
                    id="ecName"
                    placeholder="Partner, parent, or friend"
                    value={data.emergencyContactName}
                    onChange={(e) => setData({ ...data, emergencyContactName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ecPhone">Phone Number</Label>
                  <Input
                    id="ecPhone"
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={data.emergencyContactPhone}
                    onChange={(e) => setData({ ...data, emergencyContactPhone: e.target.value })}
                  />
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-6">
              {step > 0 && (
                <Button variant="outline" onClick={() => setStep(step - 1)} className="flex-1">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
              )}
              {step < steps.length - 1 ? (
                <Button
                  onClick={() => setStep(step + 1)}
                  disabled={!canProceed()}
                  className="flex-1 gradient-maternal text-primary-foreground hover:opacity-90"
                >
                  Continue <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button
                  onClick={handleComplete}
                  disabled={loading}
                  className="flex-1 gradient-maternal text-primary-foreground hover:opacity-90"
                >
                  {loading ? "Setting up..." : "Complete Setup"} 🎉
                </Button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
