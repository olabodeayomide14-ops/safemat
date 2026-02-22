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

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) throw new Error("Unauthorized");
    const user = { id: claimsData.claims.sub as string };

    if (type === "ask-ai") {
      // Check daily limit
      const today = new Date().toISOString().split("T")[0];
      const { count } = await supabase
        .from("ai_question_usage")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", `${today}T00:00:00`)
        .lte("created_at", `${today}T23:59:59`);

      if ((count ?? 0) >= 10) {
        return new Response(JSON.stringify({ error: "Daily AI question limit reached (10/day)" }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    let systemPrompt = "";
    if (type === "daily-insight") {
      systemPrompt = `You are a warm maternal health assistant. Give a brief 1-sentence daily tip for a pregnant woman at ${gestationalWeeks || 28} weeks. Use simple everyday language a teenager could understand. No medical jargon. Be encouraging.`;
    } else if (type === "risk-analysis") {
      systemPrompt = `You are a medical AI for the "Maternal" platform. Analyze the patient's symptoms. Respond with JSON: risk_level (low/medium/high), summary (1-2 simple sentences), recommendations (2-3 simple tips). Flag pre-eclampsia symptoms as high risk. Use plain language.`;
    } else {
      systemPrompt = `You are a friendly pregnancy helper for the "Maternal" app. Answer in very simple, everyday language like you're talking to a friend. Keep answers to 2-3 short sentences max. No medical jargon — explain things simply. If the question sounds urgent or alarming, always say "Please contact your doctor/midwife right away" first. Never diagnose — only share general info.`;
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
    const msg = e instanceof Error && (e.message === "No authorization header" || e.message === "Unauthorized")
      ? e.message
      : "An error occurred. Please try again.";
    return new Response(JSON.stringify({ error: msg }), {
      status: e instanceof Error && e.message === "Unauthorized" ? 401 : 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
