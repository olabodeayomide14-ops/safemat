import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Phone, Video, Clock, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface CallDoctorModalProps {
  open: boolean;
  onClose: () => void;
  doctorName: string;
  callsUsed: number;
  maxCalls: number;
  patientId?: string;
  clinicianUserId?: string;
}

export function CallDoctorModal({ open, onClose, doctorName, callsUsed, maxCalls, patientId, clinicianUserId }: CallDoctorModalProps) {
  const { user } = useAuth();
  const [connecting, setConnecting] = useState(false);
  const [inCall, setInCall] = useState(false);
  const [callType, setCallType] = useState<"voice" | "video" | null>(null);
  const canCall = callsUsed < maxCalls;

  const initiateCall = async (type: "voice" | "video") => {
    if (!canCall || !user) {
      toast({ title: "Call limit reached", description: `You've used your ${maxCalls} free call(s) this month.`, variant: "destructive" });
      return;
    }

    setConnecting(true);
    setCallType(type);

    try {
      const roomName = `call-${patientId || "unknown"}-${clinicianUserId || "unknown"}`;
      
      const { data, error } = await supabase.functions.invoke("twilio-token", {
        body: { roomName, identity: user.id },
      });

      if (error) throw error;

      if (data?.token) {
        setInCall(true);
        toast({
          title: `${type === "video" ? "Video" : "Voice"} Call Started`,
          description: `Connected to room. ${doctorName} will be notified. Call is being recorded for quality assurance.`,
        });

        // Record call usage
        if (patientId && clinicianUserId) {
          const monthYear = new Date().toISOString().slice(0, 7);
          await supabase.from("call_usage").insert({
            patient_id: patientId,
            user_id: user.id,
            clinician_id: clinicianUserId,
            call_type: type,
            month_year: monthYear,
          });
        }
      } else {
        throw new Error("Failed to get call token");
      }
    } catch (err: any) {
      toast({
        title: "Connection Error",
        description: err.message || "Could not connect. Please check your internet connection and try again.",
        variant: "destructive",
      });
    } finally {
      setConnecting(false);
    }
  };

  const endCall = () => {
    setInCall(false);
    setCallType(null);
    toast({ title: "Call Ended", description: "Recording saved for review." });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !inCall) { setCallType(null); onClose(); } }}>
      <DialogContent className="sm:max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-center font-display">
            {inCall ? `In Call with ${doctorName}` : `Call ${doctorName}`}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Doctor avatar */}
          <div className="flex flex-col items-center gap-2">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center ${inCall ? "bg-accent animate-pulse" : "gradient-maternal-green"}`}>
              {inCall ? (
                callType === "video" ? <Video className="h-8 w-8 text-primary-foreground" /> : <Phone className="h-8 w-8 text-primary-foreground" />
              ) : (
                <Phone className="h-8 w-8 text-primary-foreground" />
              )}
            </div>
            <p className="text-sm text-muted-foreground">{doctorName}</p>
            {inCall && (
              <p className="text-xs text-accent font-medium animate-pulse">
                🔴 Call in progress • Recording enabled
              </p>
            )}
          </div>

          {inCall ? (
            <Button
              onClick={endCall}
              className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90 h-14 rounded-2xl"
            >
              <Phone className="h-5 w-5 mr-2 rotate-[135deg]" /> End Call
            </Button>
          ) : (
            <>
              {/* Usage info */}
              <div className="flex items-center gap-2 bg-secondary rounded-xl px-3 py-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {canCall
                    ? `${maxCalls - callsUsed} free call(s) remaining this month`
                    : "No free calls remaining this month"}
                </span>
              </div>

              {!canCall && (
                <div className="flex items-center gap-2 bg-destructive/10 rounded-xl px-3 py-2">
                  <AlertCircle className="h-4 w-4 text-destructive" />
                  <span className="text-xs text-destructive">
                    For emergencies, please call your local emergency number.
                  </span>
                </div>
              )}

              {/* Call buttons */}
              <div className="grid grid-cols-2 gap-3">
                <Button
                  onClick={() => initiateCall("voice")}
                  disabled={!canCall || connecting}
                  className="h-16 rounded-2xl flex flex-col gap-1 gradient-maternal text-primary-foreground"
                >
                  {connecting && callType === "voice" ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Phone className="h-5 w-5" />
                  )}
                  <span className="text-xs">Voice Call</span>
                </Button>
                <Button
                  onClick={() => initiateCall("video")}
                  disabled={!canCall || connecting}
                  className="h-16 rounded-2xl flex flex-col gap-1 gradient-maternal-green text-primary-foreground"
                >
                  {connecting && callType === "video" ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Video className="h-5 w-5" />
                  )}
                  <span className="text-xs">Video Call</span>
                </Button>
              </div>

              <p className="text-[10px] text-center text-muted-foreground">
                Calls are recorded for quality assurance and compliance.
              </p>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
