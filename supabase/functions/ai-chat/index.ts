import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { type, messages, gestationalWeeks } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Check auth and daily limit for ask-ai
    const authHeader = req.headers.get("authorization");
    if (!authHeader) throw new Error("No authorization header");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Unauthorized");

    if (type === "ask-ai") {
      // Check daily limit
      const today = new Date().toISOString().split("T")[0];
      const { count } = await supabase
        .from("ai_question_usage")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", `${today}T00:00:00`)
        .lte("created_at", `${today}T23:59:59`);

      if ((count ?? 0) >= 20) {
        return new Response(JSON.stringify({ error: "Daily AI question limit reached (20/day)" }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    let systemPrompt = "";
    if (type === "daily-insight") {
      systemPrompt = `You are a caring maternal health AI assistant for the "Maternal" tele-health platform. Generate a brief, warm, medically sound daily health tip for a pregnant woman at ${gestationalWeeks || 28} weeks gestation. Keep it to 2-3 sentences. Focus on nutrition, exercise, fetal development, or wellbeing. Be encouraging and supportive. Do not give specific medical advice - encourage them to consult their doctor for concerns.`;
    } else if (type === "risk-analysis") {
      systemPrompt = `You are a medical AI assistant for the "Maternal" tele-health platform. Analyze the patient's symptoms and provide a risk assessment. Respond with a JSON object containing: risk_level (low, medium, or high), summary (2-3 sentence analysis), and recommendations (array of 2-3 actionable recommendations). Be supportive but flag genuine warning signs. Always recommend contacting their doctor for concerning symptoms. Important: pre-eclampsia symptoms (severe headache, vision changes, swelling, high BP) should always be flagged as high risk.`;
    } else {
      systemPrompt = `You are a caring, knowledgeable maternal health AI assistant for the "Maternal" tele-health platform. You help pregnant women with questions about pregnancy, symptoms, nutrition, exercise, and general wellbeing. Be warm, supportive, and evidence-based. Always recommend consulting their healthcare provider for specific medical concerns. Keep answers concise (3-5 sentences). Never diagnose conditions - only provide general information.`;
    }

    const aiMessages = [
      { role: "system", content: systemPrompt },
      ...(messages || [{ role: "user", content: "Give me a daily health tip" }]),
    ];

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: aiMessages,
        stream: type === "ask-ai",
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI service temporarily unavailable." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("AI gateway error");
    }

    if (type === "ask-ai") {
      // Log usage
      const userMessage = messages?.[messages.length - 1]?.content || "";
      await supabase.from("ai_question_usage").insert({
        user_id: user.id,
        question: userMessage,
      });

      return new Response(response.body, {
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    if (type === "risk-analysis") {
      // Try to parse JSON from the response
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const analysis = JSON.parse(jsonMatch[0]);
          return new Response(JSON.stringify(analysis), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      } catch {}
    }

    return new Response(JSON.stringify({ content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ai-chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
