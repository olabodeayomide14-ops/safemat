import { AlertTriangle, CheckCircle, MessageCircle, CalendarPlus, ArrowUpRight } from "lucide-react";

interface ActivityItem {
  icon: "alert" | "checkin" | "message" | "appointment" | "escalated";
  title: string;
  description: string;
  time: string;
}

interface Props {
  activities: ActivityItem[];
}

const iconMap = {
  alert: { icon: AlertTriangle, bg: "bg-destructive/10", color: "text-destructive" },
  checkin: { icon: CheckCircle, bg: "bg-accent/10", color: "text-accent" },
  message: { icon: MessageCircle, bg: "bg-primary/10", color: "text-primary" },
  appointment: { icon: CalendarPlus, bg: "bg-[hsl(var(--maternal-purple))]/10", color: "text-[hsl(var(--maternal-purple))]" },
  escalated: { icon: ArrowUpRight, bg: "bg-destructive/10", color: "text-destructive" },
};

export function ClinicianRecentActivity({ activities }: Props) {
  if (activities.length === 0) {
    return (
      <div className="bg-card rounded-2xl p-8 border border-border text-center">
        <p className="text-muted-foreground text-sm">No recent activity</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-lg font-display font-bold text-foreground mb-4">Recent Activity</h2>
      <div className="space-y-1">
        {activities.map((a, i) => {
          const config = iconMap[a.icon];
          const Icon = config.icon;
          return (
            <div key={i} className="flex items-start gap-3 p-3 rounded-xl hover:bg-secondary/50 transition-colors">
              <div className={`w-10 h-10 rounded-full ${config.bg} flex items-center justify-center shrink-0`}>
                <Icon className={`w-4 h-4 ${config.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">{a.title}</p>
                <p className="text-xs text-muted-foreground">{a.description}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{a.time}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
