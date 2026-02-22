import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send, MessageCircle, Shield, Users, Edit2 } from "lucide-react";
import { containsPHI, detectSplitPHI } from "@/lib/phiFilter";
import { toast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Message {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
}

export function CommunityPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const [sending, setSending] = useState(false);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [showNamePrompt, setShowNamePrompt] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [displayNames, setDisplayNames] = useState<Record<string, string>>({});
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    checkDisplayName();
    fetchMessages();

    const channel = supabase
      .channel("community")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "community_messages" }, (payload) => {
        const msg = payload.new as Message;
        const { hasPHI } = containsPHI(msg.content);
        if (hasPHI) {
          supabase.from("community_messages").delete().eq("id", msg.id).then();
          return;
        }
        setMessages(prev => [...prev, msg]);
        if (!displayNames[msg.user_id]) {
          fetchDisplayNameForUser(msg.user_id);
        }
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "community_messages" }, (payload) => {
        setMessages(prev => prev.filter(m => m.id !== (payload.old as any).id));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const checkDisplayName = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("community_display_name")
      .eq("user_id", user.id)
      .maybeSingle();
    if (data?.community_display_name) {
      setDisplayName(data.community_display_name);
    }
  };

  const fetchDisplayNameForUser = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("community_display_name, full_name")
      .eq("user_id", userId)
      .maybeSingle();
    if (data) {
      setDisplayNames(prev => ({
        ...prev,
        [userId]: data.community_display_name || data.full_name?.split(" ")[0] || "Mama",
      }));
    }
  };

  const fetchMessages = async () => {
    const { data } = await supabase
      .from("community_messages")
      .select("*")
      .order("created_at", { ascending: true })
      .limit(100);
    const msgs = (data as Message[]) || [];
    setMessages(msgs);
    const userIds = [...new Set(msgs.map(m => m.user_id))];
    for (const uid of userIds) {
      fetchDisplayNameForUser(uid);
    }
  };

  const saveDisplayName = async () => {
    if (!nameInput.trim() || !user) return;
    const { hasPHI, reason } = containsPHI(nameInput.trim());
    if (hasPHI) {
      toast({
        title: "Name blocked",
        description: `Using ${reason}s as display name is not allowed for safety.`,
        variant: "destructive",
      });
      return;
    }
    setSavingName(true);
    await supabase.from("profiles")
      .update({ community_display_name: nameInput.trim() } as any)
      .eq("user_id", user.id);
    setDisplayName(nameInput.trim());
    setShowNamePrompt(false);
    setSavingName(false);
    toast({ title: "Display name updated" });
  };

  const sendMessage = async () => {
    if (!newMsg.trim() || !user || sending) return;

    if (!displayName) {
      setShowNamePrompt(true);
      return;
    }

    // Check single message PHI
    const { hasPHI, reason } = containsPHI(newMsg.trim());
    if (hasPHI) {
      toast({
        title: "Message blocked",
        description: `Sharing ${reason}s is not allowed in the community for your safety.`,
        variant: "destructive",
      });
      return;
    }

    // Anti-splitting: check recent messages from this user
    const myRecentMessages = messages
      .filter(m => m.user_id === user.id)
      .slice(-5)
      .map(m => m.content);
    
    const { isSplit, reason: splitReason } = detectSplitPHI(myRecentMessages, newMsg.trim());
    if (isSplit) {
      toast({
        title: "Message blocked",
        description: `It looks like you're trying to share a ${splitReason} across multiple messages. This is not allowed for your safety.`,
        variant: "destructive",
      });
      return;
    }

    setSending(true);
    await supabase.from("community_messages").insert({
      user_id: user.id,
      content: newMsg.trim(),
    });
    setNewMsg("");
    setSending(false);
  };

  const getNameForUser = (userId: string) => {
    if (userId === user?.id) return displayName || "You";
    return displayNames[userId] || "Mama";
  };

  return (
    <div className="max-w-md mx-auto px-4 pt-5 flex flex-col h-[calc(100vh-5rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-maternal-purple-light flex items-center justify-center">
            <Users className="h-4 w-4 text-maternal-purple" />
          </div>
          <div>
            <h2 className="text-base font-display font-bold text-foreground">Mamas Community</h2>
            <p className="text-[10px] text-muted-foreground">Safe space for support</p>
          </div>
        </div>
        {displayName && (
          <button
            onClick={() => { setNameInput(displayName); setShowNamePrompt(true); }}
            className="flex items-center gap-1 text-[10px] text-primary font-medium hover:underline"
          >
            <Edit2 className="h-3 w-3" /> {displayName}
          </button>
        )}
      </div>

      {/* Safety Banner */}
      <div className="bg-maternal-green-light rounded-xl px-3 py-2 mb-3 flex items-center gap-2 border border-accent/15">
        <Shield className="h-3.5 w-3.5 text-accent shrink-0" />
        <p className="text-[10px] text-foreground">
          Personal info (phone, email, contacts) is automatically blocked — even across multiple messages.
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-2.5 mb-3">
        {messages.length === 0 && (
          <div className="text-center py-16">
            <div className="w-12 h-12 rounded-2xl bg-maternal-purple-light flex items-center justify-center mx-auto mb-3">
              <MessageCircle className="h-5 w-5 text-maternal-purple" />
            </div>
            <p className="text-sm font-semibold text-foreground mb-1">Start the conversation</p>
            <p className="text-xs text-muted-foreground max-w-[220px] mx-auto">
              Share your journey, ask questions, and support each other.
            </p>
          </div>
        )}
        <AnimatePresence>
          {messages.map(msg => {
            const isOwn = msg.user_id === user?.id;
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
              >
                <div className={`max-w-[78%] px-3.5 py-2.5 rounded-2xl text-sm ${
                  isOwn
                    ? "gradient-maternal text-primary-foreground rounded-br-md"
                    : "bg-card text-card-foreground border border-border rounded-bl-md"
                }`}>
                  {!isOwn && (
                    <p className="text-[10px] font-semibold mb-0.5 opacity-70">
                      {getNameForUser(msg.user_id)}
                    </p>
                  )}
                  <p className="leading-relaxed">{msg.content}</p>
                  <p className="text-[9px] opacity-50 mt-1 text-right">
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2 pb-2">
        <Input
          value={newMsg}
          onChange={e => setNewMsg(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendMessage()}
          placeholder="Share with the community..."
          className="rounded-full bg-card border-border text-sm"
        />
        <Button
          onClick={sendMessage}
          disabled={!newMsg.trim() || sending}
          size="icon"
          className="rounded-full gradient-maternal text-primary-foreground shrink-0 h-10 w-10"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>

      {/* Display Name Dialog */}
      <Dialog open={showNamePrompt} onOpenChange={setShowNamePrompt}>
        <DialogContent className="sm:max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-center font-display">
              {displayName ? "Edit Display Name" : "Choose Your Display Name"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground text-center">
            {displayName
              ? "Update your community display name."
              : "Pick a nickname for the community. This keeps your identity private."}
          </p>
          <Input
            value={nameInput}
            onChange={e => setNameInput(e.target.value)}
            placeholder="e.g. SunshineQueen, MamaBear..."
            className="text-center"
            onKeyDown={e => e.key === "Enter" && saveDisplayName()}
          />
          <Button
            onClick={saveDisplayName}
            disabled={!nameInput.trim() || savingName}
            className="w-full gradient-maternal text-primary-foreground"
          >
            {savingName ? "Saving..." : displayName ? "Update" : "Join Community"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
