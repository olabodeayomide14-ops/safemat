import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send, Sparkles, Loader2, Bot } from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string };

const ALARM_KEYWORDS = [
  "bleeding", "blood", "pain", "cramp", "contraction", "water broke", "headache severe",
  "blurred vision", "swelling", "dizzy", "fainted", "not moving", "no movement",
  "fever", "chest pain", "breathless", "unconscious", "seizure", "preeclampsia",
];

const QUICK_PROMPTS = [
  "Is this symptom normal?",
  "Safe foods to eat",
  "Exercise tips",
  "Sleep positions",
];

export function AskAIPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [questionsUsed, setQuestionsUsed] = useState(0);
  const [alarmCount, setAlarmCount] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);

  const MAX_QUESTIONS = 10;

  useEffect(() => {
    fetchUsage();
    loadChatHistory();
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchUsage = async () => {
    if (!user) return;
    const today = new Date().toISOString().split("T")[0];
    const { count } = await supabase
      .from("ai_question_usage")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", `${today}T00:00:00`)
      .lte("created_at", `${today}T23:59:59`);
    setQuestionsUsed(count || 0);
  };

  const loadChatHistory = async () => {
    if (!user) return;
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data } = await supabase
      .from("ai_question_usage")
      .select("question, answer, created_at")
      .eq("user_id", user.id)
      .gte("created_at", oneWeekAgo)
      .order("created_at", { ascending: true })
      .limit(50);

    if (data && data.length > 0) {
      const history: Msg[] = [];
      for (const row of data) {
        if (row.question) history.push({ role: "user", content: row.question });
        if (row.answer) history.push({ role: "assistant", content: row.answer });
      }
      setMessages(history);
    }
  };

  const isAlarming = (text: string) =>
    ALARM_KEYWORDS.some(k => text.toLowerCase().includes(k));

  const sendMessage = async () => {
    if (!input.trim() || isLoading || questionsUsed >= MAX_QUESTIONS) return;

    const userMsg: Msg = { role: "user", content: input };
    const allMessages = [...messages, userMsg];
    setMessages(allMessages);
    setInput("");
    setIsLoading(true);

    const newAlarmCount = isAlarming(input) ? alarmCount + 1 : alarmCount;
    setAlarmCount(newAlarmCount);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) throw new Error("Not authenticated");

      const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-chat`;
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ type: "ask-ai", messages: allMessages }),
      });

      if (resp.status === 429) {
        setMessages(prev => [...prev, { role: "assistant", content: "You've reached your daily limit of 10 questions. Come back tomorrow." }]);
        setIsLoading(false);
        return;
      }

      if (!resp.ok || !resp.body) throw new Error("Failed to stream");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let assistantSoFar = "";

      const upsertAssistant = (chunk: string) => {
        assistantSoFar += chunk;
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant") {
            return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
          }
          return [...prev, { role: "assistant", content: assistantSoFar }];
        });
      };

      let streamDone = false;
      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") { streamDone = true; break; }
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) upsertAssistant(content);
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      // Save answer to DB
      if (assistantSoFar && user) {
        const today = new Date().toISOString().split("T")[0];
        const { data: latestQ } = await supabase
          .from("ai_question_usage")
          .select("id")
          .eq("user_id", user.id)
          .gte("created_at", `${today}T00:00:00`)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (latestQ) {
          await supabase.from("ai_question_usage")
            .update({ answer: assistantSoFar })
            .eq("id", latestQ.id);
        }
      }

      if (newAlarmCount >= 2) {
        setMessages(prev => [...prev, {
          role: "assistant",
          content: "It sounds like you may have concerns that need professional attention. Please reach out to your doctor/midwife directly — go to the Dr/Midwife tab to message or call them.",
        }]);
        setAlarmCount(0);
      }

      setQuestionsUsed(prev => prev + 1);
    } catch {
      setMessages(prev => [...prev, { role: "assistant", content: "Sorry, something went wrong. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const remaining = MAX_QUESTIONS - questionsUsed;

  return (
    <div className="max-w-md mx-auto px-4 pt-5 flex flex-col h-[calc(100vh-5rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-maternal-purple-light flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-maternal-purple" />
          </div>
          <div>
            <h2 className="text-base font-display font-bold text-foreground">Ask AI</h2>
            <p className="text-[10px] text-muted-foreground">Your pregnancy assistant</p>
          </div>
        </div>
        <span className={`text-[10px] px-2.5 py-1 rounded-full font-semibold border ${
          remaining <= 0
            ? "bg-destructive/8 text-destructive border-destructive/20"
            : remaining <= 3
            ? "bg-maternal-amber-light text-maternal-amber border-maternal-amber/20"
            : "bg-maternal-green-light text-accent border-accent/20"
        }`}>
          {remaining} left today
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 mb-3">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <div className="w-14 h-14 rounded-2xl bg-maternal-purple-light flex items-center justify-center mx-auto mb-4">
              <Bot className="h-6 w-6 text-maternal-purple" />
            </div>
            <p className="text-sm font-semibold text-foreground mb-1">Hi Mama!</p>
            <p className="text-xs text-muted-foreground max-w-[240px] mx-auto mb-5">
              Ask me anything about your pregnancy. I use simple, everyday language.
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {QUICK_PROMPTS.map(q => (
                <button
                  key={q}
                  onClick={() => setInput(q)}
                  className="px-3 py-1.5 rounded-full text-xs bg-card text-foreground border border-border hover:border-primary/30 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} gap-2`}>
            {msg.role === "assistant" && (
              <div className="w-7 h-7 rounded-lg bg-maternal-purple-light flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="h-3.5 w-3.5 text-maternal-purple" />
              </div>
            )}
            <div className={`max-w-[75%] px-3.5 py-2.5 rounded-2xl text-sm ${
              msg.role === "user"
                ? "gradient-maternal text-primary-foreground rounded-br-md"
                : "bg-card text-card-foreground border border-border rounded-bl-md"
            }`}>
              <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
            </div>
          </div>
        ))}
        {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
          <div className="flex gap-2">
            <div className="w-7 h-7 rounded-lg bg-maternal-purple-light flex items-center justify-center shrink-0">
              <Bot className="h-3.5 w-3.5 text-maternal-purple" />
            </div>
            <div className="bg-card border border-border rounded-2xl px-4 py-3 rounded-bl-md">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2 pb-2">
        <Input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendMessage()}
          placeholder={remaining <= 0 ? "Daily limit reached" : "Ask about your pregnancy..."}
          disabled={remaining <= 0}
          className="rounded-full bg-card border-border text-sm"
        />
        <Button
          onClick={sendMessage}
          disabled={!input.trim() || isLoading || remaining <= 0}
          size="icon"
          className="rounded-full gradient-maternal text-primary-foreground shrink-0 h-10 w-10"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
