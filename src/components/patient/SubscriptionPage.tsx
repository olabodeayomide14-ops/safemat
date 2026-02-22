import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { Crown, Check, Sparkles, Phone, MessageCircle } from "lucide-react";

interface Subscription {
  id: string;
  plan_type: string;
  ai_credits_remaining: number;
  call_credits_remaining: number;
  is_active: boolean;
  expires_at: string | null;
}

const PLANS = [
  {
    id: "free_trial",
    name: "Free Trial",
    price: "Free",
    features: ["10 AI questions/month", "1 doctor call/month", "Community access", "Daily check-ins"],
    ai: 10,
    calls: 1,
  },
  {
    id: "mamas_care",
    name: "Mama's Care",
    price: "₦2,500/mo",
    features: ["30 AI questions/month", "3 doctor calls/month", "Priority support", "Education library", "Medication reminders"],
    ai: 30,
    calls: 3,
    popular: true,
  },
  {
    id: "mamas_premium",
    name: "Mama's Premium",
    price: "₦5,000/mo",
    features: ["Unlimited AI questions", "10 doctor calls/month", "24/7 priority support", "Full education access", "Advanced analytics", "Reward multiplier 2x"],
    ai: 999,
    calls: 10,
  },
];

interface SubscriptionPageProps {
  patient: PatientData | null;
}

export function SubscriptionPage({ patient }: SubscriptionPageProps) {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState<string | null>(null);

  useEffect(() => {
    if (user && patient) fetchSubscription();
  }, [user, patient]);

  const fetchSubscription = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle();
    setSubscription(data as Subscription | null);
    setLoading(false);
  };

  const activatePlan = async (planId: string) => {
    if (!user || !patient) return;
    setActivating(planId);
    const plan = PLANS.find(p => p.id === planId)!;

    if (subscription) {
      await supabase.from("subscriptions").update({
        plan_type: planId,
        ai_credits_remaining: plan.ai,
        call_credits_remaining: plan.calls,
      }).eq("id", subscription.id);
    } else {
      await supabase.from("subscriptions").insert({
        user_id: user.id,
        patient_id: patient.id,
        plan_type: planId,
        ai_credits_remaining: plan.ai,
        call_credits_remaining: plan.calls,
      });
    }

    toast({ title: "Plan activated!", description: `You're now on ${plan.name}` });
    setActivating(null);
    fetchSubscription();
  };

  const currentPlan = PLANS.find(p => p.id === subscription?.plan_type);

  return (
    <div className="patient-container patient-safe-bottom">
      <div className="sticky top-0 z-40 patient-topbar">
        <div className="patient-container-inner flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-maternal-purple-light flex items-center justify-center">
            <Crown className="h-5 w-5 text-maternal-purple" />
          </div>
          <div>
            <h2 className="patient-heading text-foreground">Subscription</h2>
            <p className="patient-meta text-muted-foreground">Choose your plan</p>
          </div>
        </div>
      </div>

      <div className="patient-content space-y-4">
        {/* Current Plan */}
        {subscription && currentPlan && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-2xl border border-primary/20 p-4"
          >
            <p className="text-xs font-semibold text-primary mb-1">Current Plan</p>
            <p className="text-lg font-display font-bold text-foreground">{currentPlan.name}</p>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div className="bg-secondary rounded-xl p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <span className="text-[10px] text-muted-foreground">AI Credits</span>
                </div>
                <p className="text-lg font-bold text-foreground">
                  {subscription.ai_credits_remaining >= 999 ? "∞" : subscription.ai_credits_remaining}
                </p>
              </div>
              <div className="bg-secondary rounded-xl p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Phone className="h-3.5 w-3.5 text-accent" />
                  <span className="text-[10px] text-muted-foreground">Call Credits</span>
                </div>
                <p className="text-lg font-bold text-foreground">{subscription.call_credits_remaining}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Plans */}
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Available Plans</p>
        <div className="space-y-4">
          {PLANS.map(plan => {
            const isCurrent = subscription?.plan_type === plan.id;
            return (
              <motion.div key={plan.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className={`bg-card rounded-2xl border p-5 relative ${
                  plan.popular ? "border-primary/30 shadow-maternal" : "border-border"
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-2.5 left-4 px-3 py-0.5 gradient-maternal text-primary-foreground text-[10px] font-bold rounded-full">
                    Most Popular
                  </div>
                )}
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-base font-display font-bold text-foreground">{plan.name}</p>
                    <p className="text-lg font-bold text-primary mt-0.5">{plan.price}</p>
                  </div>
                  {isCurrent && (
                    <span className="px-2.5 py-1 rounded-full bg-accent/10 text-accent text-[10px] font-semibold">
                      Current
                    </span>
                  )}
                </div>
                <div className="space-y-2 mb-4">
                  {plan.features.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-foreground">
                      <Check className="h-3.5 w-3.5 text-accent shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
                <Button
                  onClick={() => activatePlan(plan.id)}
                  disabled={isCurrent || activating === plan.id}
                  className={`w-full rounded-xl ${
                    isCurrent ? "bg-muted text-muted-foreground" :
                    plan.popular ? "gradient-maternal text-primary-foreground" :
                    "bg-secondary text-foreground hover:bg-muted"
                  }`}
                >
                  {activating === plan.id ? "Activating..." : isCurrent ? "Current Plan" : "Choose Plan"}
                </Button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
