import { useSessionTimeout } from "@/hooks/useSessionTimeout";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Clock } from "lucide-react";

export function SessionTimeoutWarning() {
  const { showWarning, dismissWarning } = useSessionTimeout();

  return (
    <Dialog open={showWarning} onOpenChange={(open) => { if (!open) dismissWarning(); }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-destructive" />
            Session Expiring
          </DialogTitle>
          <DialogDescription>
            Your session will expire in 2 minutes due to inactivity. Click below to stay signed in.
          </DialogDescription>
        </DialogHeader>
        <Button onClick={dismissWarning} className="w-full gradient-maternal text-primary-foreground">
          Stay Signed In
        </Button>
      </DialogContent>
    </Dialog>
  );
}
