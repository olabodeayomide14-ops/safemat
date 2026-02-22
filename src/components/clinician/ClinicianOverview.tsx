import { Users, AlertTriangle, CalendarCheck, ClipboardCheck } from "lucide-react";

interface Props {
  totalPatients: number;
  highRisk: number;
  pendingReviews: number;
}

export function ClinicianOverview({ totalPatients, highRisk, pendingReviews }: Props) {
  const cards = [
    { icon: Users, label: "Total Patients", value: totalPatients, badge: null, bgIcon: "bg-primary/10", textIcon: "text-primary" },
    { icon: AlertTriangle, label: "High Risk", value: highRisk, badge: highRisk > 0 ? "Urgent" : null, bgIcon: "bg-destructive/10", textIcon: "text-destructive" },
    { icon: CalendarCheck, label: "Appointments", value: "—", badge: null, bgIcon: "bg-[hsl(var(--maternal-purple))]/10", textIcon: "text-[hsl(var(--maternal-purple))]" },
    { icon: ClipboardCheck, label: "Pending Reviews", value: pendingReviews, badge: null, bgIcon: "bg-accent/10", textIcon: "text-accent" },
  ];

  return (
    <div>
      <h2 className="text-lg font-display font-bold text-foreground mb-4">Today's Overview</h2>
      <div className="grid grid-cols-2 gap-3">
        {cards.map((card, i) => (
          <div key={i} className="bg-card rounded-2xl p-4 border border-border">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl ${card.bgIcon} flex items-center justify-center`}>
                <card.icon className={`w-5 h-5 ${card.textIcon}`} />
              </div>
              {card.badge && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-destructive/10 text-destructive">
                  {card.badge}
                </span>
              )}
            </div>
            <p className="text-2xl font-bold text-foreground">{card.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
