import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send, Loader2, Phone, Video, MessageCircle, AlertCircle } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { PatientData } from "@/pages/PatientDashboard";
import { CallDoctorModal } from "./CallDoctorModal";

interface ChatMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
}

interface PatientChatProps {
  patient: PatientData | null;
}

export function PatientChat({ patient }: PatientChatProps) {
  const { user } = useAuth();
  const [clinician, setClinician] = useState<{ user_id: string; name: string } | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const [sending, setSending] = useState(false);
  const [creditsUsed, setCreditsUsed] = useState(0);
  const [callsUsed, setCallsUsed] = useState(0);
  const [showCallModal, setShowCallModal] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const MAX_CHAT_CREDITS = 20;
  const monthYear = new Date().toISOString().slice(0, 7);

  useEffect(() => {
    if (user && patient) {
      fetchClinician();
      fetchCredits();
      fetchCallUsage();
    }
  }, [user, patient]);

  useEffect(() => {
    if (!user || !clinician) return;
    fetchMessages();

    const channel = supabase
      .channel(`patient-chat-${user.id}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "chat_messages",
      }, (payload) => {
        const msg = payload.new as ChatMessage;
        if (
          (msg.sender_id === user.id && msg.receiver_id === clinician.user_id) ||
          (msg.sender_id === clinician.user_id && msg.receiver_id === user.id)
        ) {
          setMessages(prev => [...prev, msg]);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, clinician]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchClinician = async () => {
    if (!patient) return;
    const { data } = await supabase
      .from("clinician_assignments")
      .select("clinician_id")
      .eq("patient_id", patient.id)
      .limit(1)
      .maybeSingle();

    if (data) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", data.clinician_id)
        .maybeSingle();
      setClinician({
        user_id: data.clinician_id,
        name: profile?.full_name || "Your Doctor/Midwife",
      });
    }
  };

  const fetchCredits = async () => {
    if (!patient) return;
    const { data } = await supabase
      .from("chat_credit_usage")
      .select("messages_used")
      .eq("patient_id", patient.id)
      .eq("month_year", monthYear)
      .maybeSingle();
    setCreditsUsed(data?.messages_used || 0);
  };

  const fetchCallUsage = async () => {
    if (!patient) return;
    const { count } = await supabase
      .from("call_usage")
      .select("*", { count: "exact", head: true })
      .eq("patient_id", patient.id)
      .eq("month_year", monthYear);
    setCallsUsed(count || 0);
  };

  const fetchMessages = async () => {
    if (!user || !clinician) return;
    const { data } = await supabase
      .from("chat_messages")
      .select("*")
      .or(`and(sender_id.eq.${user.id},receiver_id.eq.${clinician.user_id}),and(sender_id.eq.${clinician.user_id},receiver_id.eq.${user.id})`)
      .order("created_at", { ascending: true })
      .limit(200);
    setMessages((data as ChatMessage[]) || []);
  };

  const sendMessage = async () => {
    if (!newMsg.trim() || !user || !clinician || sending) return;
    if (creditsUsed >= MAX_CHAT_CREDITS) {
      toast({ title: "Chat limit reached", description: "You've used all 20 chat credits this month.", variant: "destructive" });
      return;
    }
    setSending(true);

    await supabase.from("chat_messages").insert({
      sender_id: user.id,
      receiver_id: clinician.user_id,
      content: newMsg.trim(),
    });

    const { data: existing } = await supabase
      .from("chat_credit_usage")
      .select("id, messages_used")
      .eq("patient_id", patient!.id)
      .eq("month_year", monthYear)
      .maybeSingle();

    if (existing) {
      await supabase.from("chat_credit_usage").update({
        messages_used: existing.messages_used + 1,
      }).eq("id", existing.id);
    } else {
      await supabase.from("chat_credit_usage").insert({
        patient_id: patient!.id,
        user_id: user.id,
        month_year: monthYear,
        messages_used: 1,
      });
    }

    setCreditsUsed(prev => prev + 1);
    setNewMsg("");
    setSending(false);
  };

  if (!clinician) {
    return (
      <div className="max-w-md mx-auto px-4 pt-12 text-center">
        <div className="w-16 h-16 rounded-full bg-maternal-coral-light flex items-center justify-center mx-auto mb-4">
          <MessageCircle className="h-7 w-7 text-primary" />
        </div>
        <h2 className="text-lg font-display font-bold text-foreground mb-2">My Doctor/Midwife</h2>
        <p className="text-sm text-muted-foreground max-w-[240px] mx-auto">
          No doctor/midwife assigned yet. Your hospital will assign one soon.
        </p>
      </div>
    );
  }

  const remainingCredits = MAX_CHAT_CREDITS - creditsUsed;

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full gradient-maternal-green flex items-center justify-center">
            <MessageCircle className="h-4 w-4 text-primary-foreground" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{clinician.name}</p>
            <p className="text-[10px] text-muted-foreground">{remainingCredits} messages left</p>
          </div>
        </div>
        <div className="flex gap-1">
          <Button size="icon" variant="outline" className="h-8 w-8 rounded-full" onClick={() => setShowCallModal(true)}>
            <Phone className="h-3.5 w-3.5" />
          </Button>
          <Button size="icon" variant="outline" className="h-8 w-8 rounded-full" onClick={() => setShowCallModal(true)}>
            <Video className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {remainingCredits <= 5 && remainingCredits > 0 && (
        <div className="bg-maternal-amber-light px-4 py-2 flex items-center gap-2">
          <AlertCircle className="h-3.5 w-3.5 text-maternal-amber shrink-0" />
          <p className="text-[10px] text-maternal-amber">{remainingCredits} chat credits remaining this month</p>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <div className="text-center text-muted-foreground text-sm py-12">
            Send a message to {clinician.name} 💬
          </div>
        )}
        {messages.map(msg => {
          const isOwn = msg.sender_id === user?.id;
          return (
            <div key={msg.id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm ${
                isOwn
                  ? "gradient-maternal text-primary-foreground rounded-br-md"
                  : "bg-card text-card-foreground border border-border rounded-bl-md"
              }`}>
                <p>{msg.content}</p>
                <p className="text-[9px] opacity-50 mt-1">
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Sticky Input above bottom nav */}
      <div className="sticky bottom-0 bg-background border-t border-border px-4 py-2.5">
        <div className="flex gap-2">
          <Input
            value={newMsg}
            onChange={e => setNewMsg(e.target.value)}
            onKeyDown={e => e.key === "Enter" && sendMessage()}
            placeholder={creditsUsed >= MAX_CHAT_CREDITS ? "Monthly limit reached" : `Message ${clinician.name}...`}
            disabled={creditsUsed >= MAX_CHAT_CREDITS}
            className="rounded-full bg-card"
          />
          <Button
            onClick={sendMessage}
            disabled={!newMsg.trim() || sending || creditsUsed >= MAX_CHAT_CREDITS}
            size="icon"
            className="rounded-full gradient-maternal text-primary-foreground shrink-0"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <CallDoctorModal
        open={showCallModal}
        onClose={() => setShowCallModal(false)}
        doctorName={clinician.name}
        callsUsed={callsUsed}
        maxCalls={1}
      />
    </div>
  );
}
