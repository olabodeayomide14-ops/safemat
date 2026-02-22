import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { PatientData } from "@/pages/PatientDashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import {
  Gift, Star, Trophy, Zap, Send, Flame, Target, Award
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

interface Reward {
  id: string;
  name: string;
  description: string | null;
  points_required: number;
  reward_type: string;
  delivery_timeline: string | null;
}

interface RewardsPageProps {
  patient: PatientData | null;
}

export function RewardsPage({ patient }: RewardsPageProps) {
  const { user } = useAuth();
  const [totalPoints, setTotalPoints] = useState(0);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [streaks, setStreaks] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"eligible" | "all" | "gift">("eligible");
  const [loading, setLoading] = useState(true);
  const [showRedeem, setShowRedeem] = useState<Reward | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  const [giftUsername, setGiftUsername] = useState("");
  const [giftPoints, setGiftPoints] = useState("");
  const [gifting, setGifting] = useState(false);
  const [monthlyGifted, setMonthlyGifted] = useState(0);

  useEffect(() => {
    if (user && patient) {
      fetchPoints();
      fetchRewards();
      fetchStreaks();
      fetchMonthlyGifts();
    }
  }, [user, patient]);

  const fetchPoints = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("points_ledger")
      .select("points")
      .eq("user_id", user.id);
    const total = (data || []).reduce((sum, r) => sum + r.points, 0);
    setTotalPoints(total);
    setLoading(false);
  };

  const fetchRewards = async () => {
    const { data } = await supabase
      .from("rewards")
      .select("*")
      .eq("is_active", true)
      .order("points_required", { ascending: true });
    setRewards((data as Reward[]) || []);
  };

  const fetchStreaks = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("streaks")
      .select("*")
      .eq("user_id", user.id);
    setStreaks(data || []);
  };

  const fetchMonthlyGifts = async () => {
    if (!user) return;
    const monthYear = new Date().toISOString().slice(0, 7);
    const { data } = await supabase
      .from("point_gifts")
      .select("points")
      .eq("sender_user_id", user.id)
      .eq("month_year", monthYear);
    setMonthlyGifted((data || []).reduce((s, r) => s + r.points, 0));
  };

  const redeemReward = async () => {
    if (!showRedeem || !user || !patient) return;
    if (totalPoints < showRedeem.points_required) {
      toast({ title: "Not enough points", variant: "destructive" });
      return;
    }
    setRedeeming(true);
    // Deduct points
    await supabase.from("points_ledger").insert({
      user_id: user.id, patient_id: patient.id,
      points: -showRedeem.points_required,
      reason: `Redeemed: ${showRedeem.name}`,
      reference_type: "redemption",
    });
    // Create redemption record
    await supabase.from("reward_redemptions").insert({
      user_id: user.id, patient_id: patient.id,
      reward_id: showRedeem.id, points_spent: showRedeem.points_required,
      digital_code: showRedeem.reward_type === "digital" ? crypto.randomUUID().slice(0, 8).toUpperCase() : null,
    });
    toast({ title: "Reward redeemed!", description: showRedeem.reward_type === "digital" ? "Check your rewards history for the code." : "Physical reward will be shipped within 2 weeks." });
    setShowRedeem(null);
    setRedeeming(false);
    fetchPoints();
  };

  const sendGift = async () => {
    if (!user || !patient || !giftUsername.trim() || !giftPoints) return;
    const pts = parseInt(giftPoints);
    if (isNaN(pts) || pts <= 0 || pts > 10 || monthlyGifted + pts > 10) {
      toast({ title: "Gift limit", description: "You can gift up to 10 points per month.", variant: "destructive" });
      return;
    }
    if (pts > totalPoints) {
      toast({ title: "Not enough points", variant: "destructive" });
      return;
    }
    setGifting(true);
    // Find user by community display name
    const { data: receiver } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("community_display_name", giftUsername.trim())
      .maybeSingle();
    if (!receiver) {
      toast({ title: "User not found", description: "Check the username and try again.", variant: "destructive" });
      setGifting(false);
      return;
    }
    const monthYear = new Date().toISOString().slice(0, 7);
    // Deduct from sender
    await supabase.from("points_ledger").insert({
      user_id: user.id, patient_id: patient.id,
      points: -pts, reason: `Gift to ${giftUsername}`, reference_type: "gift",
    });
    // Record gift
    await supabase.from("point_gifts").insert({
      sender_user_id: user.id, receiver_user_id: receiver.user_id,
      points: pts, month_year: monthYear,
    });
    toast({ title: "Gift sent!", description: `${pts} points gifted to ${giftUsername}` });
    setGiftUsername(""); setGiftPoints("");
    setGifting(false);
    fetchPoints();
    fetchMonthlyGifts();
  };

  const checkinStreak = streaks.find(s => s.streak_type === "checkin");
  const medStreak = streaks.find(s => s.streak_type === "medication");
  const eligible = rewards.filter(r => r.points_required <= totalPoints);

  return (
    <div className="patient-container patient-safe-bottom">
      <div className="sticky top-0 z-40 patient-topbar">
        <div className="patient-container-inner flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-maternal-amber-light flex items-center justify-center">
              <Trophy className="h-5 w-5 text-maternal-amber" />
            </div>
            <div>
              <h2 className="patient-heading text-foreground">Rewards</h2>
              <p className="patient-meta text-muted-foreground">Earn & redeem points</p>
            </div>
          </div>
        </div>
      </div>

      <div className="patient-content space-y-4">
        {/* Points Overview */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="gradient-maternal rounded-2xl p-5 text-primary-foreground"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs opacity-80">Total Points</p>
              <p className="text-3xl font-display font-bold">{totalPoints}</p>
              <p className="text-xs opacity-70 mt-1">Keep checking in to earn more!</p>
            </div>
            <div className="w-16 h-16 rounded-full bg-primary-foreground/15 flex items-center justify-center">
              <Star className="h-8 w-8" />
            </div>
          </div>
        </motion.div>

        {/* Streaks */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-card rounded-2xl border border-border p-4">
            <div className="flex items-center gap-2 mb-2">
              <Flame className="h-4 w-4 text-destructive" />
              <span className="text-xs font-semibold text-foreground">Check-in Streak</span>
            </div>
            <p className="text-2xl font-display font-bold text-foreground">{checkinStreak?.current_streak || 0}</p>
            <p className="text-[10px] text-muted-foreground">Best: {checkinStreak?.longest_streak || 0} days</p>
          </div>
          <div className="bg-card rounded-2xl border border-border p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="h-4 w-4 text-accent" />
              <span className="text-xs font-semibold text-foreground">Med Adherence</span>
            </div>
            <p className="text-2xl font-display font-bold text-foreground">{medStreak?.current_streak || 0}</p>
            <p className="text-[10px] text-muted-foreground">Best: {medStreak?.longest_streak || 0} days</p>
          </div>
        </div>

        {/* How to earn */}
        <div className="bg-maternal-green-light rounded-2xl border border-accent/15 p-4">
          <p className="text-xs font-semibold text-accent mb-2">How to Earn Points</p>
          <div className="space-y-1.5 text-xs text-foreground">
            <p>✅ Daily check-in: <strong>5 pts</strong></p>
            <p>💊 Medication adherence: <strong>3 pts/dose</strong></p>
            <p>🔥 7-day streak bonus: <strong>20 pts</strong></p>
            <p>💬 Community post: <strong>2 pts</strong></p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-muted rounded-xl p-1">
          {([
            { id: "eligible" as const, label: "Eligible" },
            { id: "all" as const, label: "All Rewards" },
            { id: "gift" as const, label: "Gift" },
          ]).map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                activeTab === tab.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >{tab.label}</button>
          ))}
        </div>

        {/* Rewards List */}
        {(activeTab === "eligible" || activeTab === "all") && (
          <div className="space-y-3">
            {(activeTab === "eligible" ? eligible : rewards).length === 0 ? (
              <div className="text-center py-12">
                <Gift className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">
                  {activeTab === "eligible" ? "Keep earning points to unlock rewards!" : "No rewards available yet."}
                </p>
              </div>
            ) : (
              (activeTab === "eligible" ? eligible : rewards).map(reward => (
                <motion.div key={reward.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  className="bg-card rounded-2xl border border-border p-4"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        reward.reward_type === "digital" ? "bg-maternal-purple-light" : "bg-maternal-amber-light"
                      }`}>
                        {reward.reward_type === "digital"
                          ? <Zap className="h-5 w-5 text-maternal-purple" />
                          : <Gift className="h-5 w-5 text-maternal-amber" />}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{reward.name}</p>
                        {reward.description && <p className="text-[10px] text-muted-foreground">{reward.description}</p>}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-primary">{reward.points_required}</p>
                      <p className="text-[9px] text-muted-foreground">points</p>
                    </div>
                  </div>
                  {reward.delivery_timeline && (
                    <p className="text-[10px] text-muted-foreground mb-2">📦 {reward.delivery_timeline}</p>
                  )}
                  <Button
                    onClick={() => setShowRedeem(reward)}
                    disabled={totalPoints < reward.points_required}
                    size="sm"
                    className={`w-full rounded-xl text-xs h-8 ${
                      totalPoints >= reward.points_required
                        ? "gradient-maternal text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {totalPoints >= reward.points_required ? "Redeem" : `Need ${reward.points_required - totalPoints} more pts`}
                  </Button>
                </motion.div>
              ))
            )}
          </div>
        )}

        {/* Gift Tab */}
        {activeTab === "gift" && (
          <div className="bg-card rounded-2xl border border-border p-4 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <Send className="h-4 w-4 text-primary" />
              <p className="text-sm font-semibold text-foreground">Gift Points</p>
            </div>
            <p className="text-xs text-muted-foreground">Send up to 10 points/month to other mamas. ({10 - monthlyGifted} remaining)</p>
            <Input value={giftUsername} onChange={e => setGiftUsername(e.target.value)} placeholder="Recipient's community username" />
            <Input type="number" value={giftPoints} onChange={e => setGiftPoints(e.target.value)} placeholder="Points to send" min={1} max={10 - monthlyGifted} />
            <Button onClick={sendGift} disabled={!giftUsername.trim() || !giftPoints || gifting}
              className="w-full gradient-maternal text-primary-foreground rounded-xl"
            >
              {gifting ? "Sending..." : "Send Gift"}
            </Button>
          </div>
        )}
      </div>

      {/* Redeem Dialog */}
      <Dialog open={!!showRedeem} onOpenChange={() => setShowRedeem(null)}>
        <DialogContent className="sm:max-w-xs rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display">Confirm Redemption</DialogTitle>
          </DialogHeader>
          {showRedeem && (
            <div className="space-y-3">
              <div className="text-center">
                <Award className="h-10 w-10 text-primary mx-auto mb-2" />
                <p className="text-sm font-semibold text-foreground">{showRedeem.name}</p>
                <p className="text-2xl font-bold text-primary mt-1">{showRedeem.points_required} pts</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Balance after: {totalPoints - showRedeem.points_required} pts
                </p>
              </div>
              <Button onClick={redeemReward} disabled={redeeming} className="w-full gradient-maternal text-primary-foreground rounded-xl">
                {redeeming ? "Redeeming..." : "Confirm Redeem"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
