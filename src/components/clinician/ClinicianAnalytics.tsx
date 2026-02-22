interface Props {
  highRisk: number;
  mediumRisk: number;
  lowRisk: number;
  totalPatients: number;
}

export function ClinicianAnalytics({ highRisk, mediumRisk, lowRisk, totalPatients }: Props) {
  const total = totalPatients || 1;
  const risks = [
    { label: "High Risk", count: highRisk, pct: Math.round((highRisk / total) * 100), color: "bg-destructive", textColor: "text-destructive" },
    { label: "Medium Risk", count: mediumRisk, pct: Math.round((mediumRisk / total) * 100), color: "bg-[hsl(var(--maternal-amber))]", textColor: "text-[hsl(var(--maternal-amber))]" },
    { label: "Low Risk", count: lowRisk, pct: Math.round((lowRisk / total) * 100), color: "bg-accent", textColor: "text-accent" },
  ];

  return (
    <div>
      <h2 className="text-lg font-display font-bold text-foreground mb-4">Weekly Analytics</h2>

      <div className="bg-card rounded-2xl border border-border p-5 mb-4">
        <h3 className="text-sm font-semibold text-foreground mb-4">Risk Distribution</h3>
        <div className="space-y-4">
          {risks.map((r) => (
            <div key={r.label}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm text-foreground">{r.label}</span>
                <span className={`text-sm font-semibold ${r.textColor}`}>{r.pct}%</span>
              </div>
              <div className="h-2.5 bg-secondary rounded-full overflow-hidden">
                <div
                  className={`h-full ${r.color} rounded-full transition-all duration-500`}
                  style={{ width: `${r.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
