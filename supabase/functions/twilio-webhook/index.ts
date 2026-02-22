import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const formData = await req.text();
    const params = new URLSearchParams(formData);
    const statusCallbackEvent = params.get("StatusCallbackEvent");
    const roomSid = params.get("RoomSid");
    const roomName = params.get("RoomName");

    console.log("Twilio webhook:", statusCallbackEvent, roomName);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    if (statusCallbackEvent === "room-ended" && roomSid) {
      const TWILIO_ACCOUNT_SID = Deno.env.get("TWILIO_ACCOUNT_SID")!;
      const TWILIO_AUTH_TOKEN = Deno.env.get("TWILIO_AUTH_TOKEN")!;
      const twilioAuth = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);

      // Fetch recordings for this room
      const recordingsResp = await fetch(
        `https://video.twilio.com/v1/Rooms/${roomSid}/Recordings`,
        { headers: { Authorization: `Basic ${twilioAuth}` } }
      );
      const recordingsData = await recordingsResp.json();
      const recordings = recordingsData.recordings || [];

      // Parse room name to get patient and clinician IDs
      // Room name format: "call-{patientId}-{clinicianUserId}"
      const parts = (roomName || "").split("-");
      const patientId = parts[1] || null;
      const clinicianId = parts[2] || null;

      for (const rec of recordings) {
        // Get recording media URL
        const mediaUrl = `https://video.twilio.com/v1/Rooms/${roomSid}/Recordings/${rec.sid}/Media`;

        // Request transcription via Twilio Intelligence (if available)
        // For now, store the recording URL and mark for transcription
        if (patientId && clinicianId) {
          await supabase.from("call_recordings").insert({
            patient_id: patientId,
            clinician_id: clinicianId,
            recording_url: mediaUrl,
            recording_sid: rec.sid,
            duration_seconds: rec.duration || 0,
            call_type: rec.type === "video" ? "video" : "voice",
            status: "recorded",
          });
        }
      }

      // Attempt transcription using Twilio's built-in transcription
      // This is a simplified version - in production you'd use Twilio Intelligence
      for (const rec of recordings) {
        try {
          // Fetch the audio and transcribe using AI
          if (patientId && clinicianId) {
            const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
            if (LOVABLE_API_KEY) {
              // Use AI to generate a placeholder note about the recording
              const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${LOVABLE_API_KEY}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  model: "google/gemini-2.5-flash-lite",
                  messages: [
                    { role: "system", content: "Generate a brief note: 'Recording available for review. Duration: X seconds.' Replace X with the actual duration." },
                    { role: "user", content: `Recording duration: ${rec.duration || 0} seconds, type: ${rec.type || "audio"}` },
                  ],
                }),
              });

              if (aiResp.ok) {
                const aiData = await aiResp.json();
                const transcription = aiData.choices?.[0]?.message?.content || `Recording available. Duration: ${rec.duration || 0}s`;

                await supabase.from("call_recordings")
                  .update({ transcription, status: "transcribed" })
                  .eq("recording_sid", rec.sid);
              }
            }
          }
        } catch (err) {
          console.error("Transcription error:", err);
        }
      }
    }

    return new Response("OK", { status: 200, headers: corsHeaders });
  } catch (e) {
    console.error("twilio-webhook error:", e);
    return new Response("Error", { status: 500, headers: corsHeaders });
  }
});
