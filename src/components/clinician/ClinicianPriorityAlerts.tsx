import { AlertTriangle, Stethoscope, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface PatientAlert {
  id: string;
  name: string;
  riskLevel: string;
  symptoms: string[];
  wellbeingScore: number;
  checkinTime: string;
  patientUserId: string;
  dueDate: string | null;
}

interface Props {
  alerts: PatientAlert[];
  onReview: (patientUserId: string, name: string) => void;
}

export function ClinicianPriorityAlerts({ alerts, onReview }: Props) {
  if (alerts.length === 0) {
    return (
      <div className="bg-[hsl(var(--maternal-green-light))] rounded-2xl p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-[hsl(var(--accent))]/10 flex items-center justify-center mx-auto mb-3">
          <Stethoscope className="w-6 h-6 text-accent" />
        </div>
        <p className="font-medium text-accent">All patients are stable</p>
        <p className="text-xs text-muted-foreground mt-1">No priority alerts at this time</p>
      </div>
    );
  }

  return (
    <div>
      {/* Alert header */}
      <div className="bg-destructive/5 rounded-2xl p-4 mb-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5 text-destructive" />
        </div>
        <div className="flex-1">
          <p className="font-semibold text-foreground">Priority Alerts</p>
          <p className="text-sm text-destructive">{alerts.length} patient{alerts.length > 1 ? "s" : ""} need{alerts.length === 1 ? "s" : ""} immediate review</p>
        </div>
        <span className="w-8 h-8 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center text-sm font-bold">
          {alerts.length}
        </span>
      </div>

      {/* Alert cards */}
      <div className="space-y-4">
        {alerts.map((alert) => (
          <div key={alert.id} className="bg-card rounded-2xl border border-border p-4">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-11 h-11 rounded-full bg-destructive/10 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-destructive" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground">{alert.name}</p>
                <p className="text-xs text-muted-foreground">
                  {alert.dueDate ? `Due: ${new Date(alert.dueDate).toLocaleDateString()}` : ""}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-destructive text-destructive-foreground uppercase">
                High Risk
              </span>
            </div>

            {alert.symptoms.length > 0 && (
              <div className="bg-destructive/5 rounded-xl p-3 mb-3">
                <p className="text-xs font-medium text-destructive mb-2">
                  Recent Symptoms ({alert.checkinTime}):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {alert.symptoms.map((s, i) => (
                    <span key={i} className="px-2.5 py-1 bg-card rounded-lg text-xs text-destructive border border-destructive/10">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between mb-3">
              <Progress value={(alert.wellbeingScore / 5) * 100} className="h-2 flex-1 mr-3" />
              <span className="text-sm font-semibold text-destructive">
                Wellbeing: {alert.wellbeingScore}/5
              </span>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={() => onReview(alert.patientUserId, alert.name)}
                className="flex-1 gradient-maternal text-primary-foreground rounded-xl"
              >
                <Stethoscope className="h-4 w-4 mr-2" /> Review Now
              </Button>
              <Button
                variant="destructive"
                className="flex-1 rounded-xl"
                onClick={() => onReview(alert.patientUserId, alert.name)}
              >
                <ArrowUpRight className="h-4 w-4 mr-2" /> Escalate
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
