import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function validateTwilioSignature(
  req: Request,
  body: string,
  authToken: string
): Promise<boolean> {
  try {
    const signature = req.headers.get("X-Twilio-Signature");
    if (!signature) return false;

    const url = new URL(req.url);
    // Reconstruct the full URL Twilio used (the public edge function URL)
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const fullUrl = `${supabaseUrl}/functions/v1/twilio-webhook`;

    // Parse form params and sort them
    const params = new URLSearchParams(body);
    const sortedParams = Array.from(params.entries()).sort(([a], [b]) => a.localeCompare(b));
    let dataString = fullUrl;
    for (const [key, value] of sortedParams) {
      dataString += key + value;
    }

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(authToken),
      { name: "HMAC", hash: "SHA-1" },
      false,
      ["sign"]
    );

    const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(dataString));
    const computed = btoa(String.fromCharCode(...new Uint8Array(sig)));

    return computed === signature;
  } catch (e) {
    console.error("Signature validation error:", e);
    return false;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.text();
    const TWILIO_AUTH_TOKEN = Deno.env.get("TWILIO_AUTH_TOKEN")!;

    // Validate Twilio signature
    const isValid = await validateTwilioSignature(req, body, TWILIO_AUTH_TOKEN);
    if (!isValid) {
      console.error("Invalid Twilio signature - rejecting webhook");
      return new Response("Forbidden", { status: 403, headers: corsHeaders });
    }

    const params = new URLSearchParams(body);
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
      const twilioAuth = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);

      const recordingsResp = await fetch(
        `https://video.twilio.com/v1/Rooms/${roomSid}/Recordings`,
        { headers: { Authorization: `Basic ${twilioAuth}` } }
      );
      const recordingsData = await recordingsResp.json();
      const recordings = recordingsData.recordings || [];

      const parts = (roomName || "").split("-");
      const patientId = parts[1] || null;
      const clinicianId = parts[2] || null;

      // Validate UUIDs
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (patientId && clinicianId && uuidRegex.test(patientId) && uuidRegex.test(clinicianId)) {
        for (const rec of recordings) {
          const mediaUrl = `https://video.twilio.com/v1/Rooms/${roomSid}/Recordings/${rec.sid}/Media`;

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

        for (const rec of recordings) {
          try {
            const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
            if (LOVABLE_API_KEY) {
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
          } catch (err) {
            console.error("Transcription error:", err);
          }
        }
      } else {
        console.error("Invalid patient/clinician IDs in room name:", roomName);
      }
    }

    return new Response("OK", { status: 200, headers: corsHeaders });
  } catch (e) {
    console.error("twilio-webhook error:", e);
    return new Response("Error", { status: 500, headers: corsHeaders });
  }
});
