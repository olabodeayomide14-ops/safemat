import { ClipboardPlus, FileText, TrendingUp, Users } from "lucide-react";

export function ClinicianQuickResources() {
  const resources = [
    { icon: ClipboardPlus, title: "Clinical Guidelines", desc: "Access protocols", gradient: "from-destructive to-destructive/80" },
    { icon: FileText, title: "Patient Records", desc: "View history", gradient: "from-primary to-primary/80" },
    { icon: TrendingUp, title: "Reports", desc: "Generate insights", gradient: "from-[hsl(var(--maternal-purple))] to-[hsl(var(--maternal-purple))]/80" },
    { icon: Users, title: "Team Directory", desc: "Contact staff", gradient: "from-primary to-[hsl(var(--maternal-purple))]" },
  ];

  return (
    <div>
      <h2 className="text-lg font-display font-bold text-foreground mb-4">Quick Resources</h2>
      <div className="grid grid-cols-2 gap-3">
        {resources.map((r, i) => (
          <div
            key={i}
            className={`bg-gradient-to-br ${r.gradient} rounded-2xl p-4 text-white cursor-pointer hover:opacity-90 transition-opacity min-h-[120px] flex flex-col justify-between`}
          >
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-3">
              <r.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-sm">{r.title}</p>
              <p className="text-xs opacity-80">{r.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
