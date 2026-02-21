import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Phone, Video, Clock, AlertCircle } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface CallDoctorModalProps {
  open: boolean;
  onClose: () => void;
  doctorName: string;
  callsUsed: number;
  maxCalls: number;
}

export function CallDoctorModal({ open, onClose, doctorName, callsUsed, maxCalls }: CallDoctorModalProps) {
  const [callType, setCallType] = useState<"voice" | "video" | null>(null);
  const canCall = callsUsed < maxCalls;

  const initiateCall = (type: "voice" | "video") => {
    if (!canCall) {
      toast({ title: "Call limit reached", description: `You've used your ${maxCalls} free call(s) this month.`, variant: "destructive" });
      return;
    }
    setCallType(type);
    // In production, integrate with WebRTC/Twilio/Agora
    toast({
      title: `${type === "video" ? "Video" : "Voice"} Call`,
      description: `Connecting you to ${doctorName}... This feature requires a video calling integration (e.g. Twilio, Agora).`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { setCallType(null); onClose(); } }}>
      <DialogContent className="sm:max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-center font-display">
            Call {doctorName}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Doctor avatar placeholder */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-20 h-20 rounded-full gradient-maternal-green flex items-center justify-center">
              <Phone className="h-8 w-8 text-primary-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">{doctorName}</p>
          </div>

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
              disabled={!canCall}
              className="h-16 rounded-2xl flex flex-col gap-1 gradient-maternal text-primary-foreground"
            >
              <Phone className="h-5 w-5" />
              <span className="text-xs">Voice Call</span>
            </Button>
            <Button
              onClick={() => initiateCall("video")}
              disabled={!canCall}
              className="h-16 rounded-2xl flex flex-col gap-1 gradient-maternal-green text-primary-foreground"
            >
              <Video className="h-5 w-5" />
              <span className="text-xs">Video Call</span>
            </Button>
          </div>

          <p className="text-[10px] text-center text-muted-foreground">
            Video calls require a stable internet connection.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
