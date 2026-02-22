import { useState } from "react";
import { Users, Search, Eye, Stethoscope, MessageCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface PatientItem {
  id: string;
  patientDbId?: string;
  name: string;
  riskLevel: string;
  dueDate: string | null;
  wellbeingScore: number | null;
  symptoms: string[];
  lastCheckinAgo: string;
  patientUserId: string;
}

interface Props {
  patients: PatientItem[];
  onChat: (patientUserId: string, name: string) => void;
  onViewDetails?: (patientDbId: string, patientUserId: string, name: string) => void;
}

export function ClinicianPatientList({ patients, onChat, onViewDetails }: Props) {
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState<string>("all");

  const filtered = patients.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesRisk = riskFilter === "all" || p.riskLevel === riskFilter;
    return matchesSearch && matchesRisk;
  });

  const riskCounts = {
    all: patients.length,
    high: patients.filter((p) => p.riskLevel === "high").length,
    medium: patients.filter((p) => p.riskLevel === "medium").length,
    low: patients.filter((p) => p.riskLevel === "low").length,
  };

  const filters = [
    { id: "all", label: `All (${riskCounts.all})` },
    { id: "high", label: `High Risk (${riskCounts.high})` },
    { id: "medium", label: `Medium (${riskCounts.medium})` },
    { id: "low", label: `Low (${riskCounts.low})` },
  ];

  const riskBadge = (level: string) => {
    switch (level) {
      case "high":
        return "bg-destructive text-destructive-foreground";
      case "medium":
        return "bg-[hsl(var(--maternal-amber))] text-white";
      default:
        return "bg-accent text-accent-foreground";
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-display font-bold text-foreground">Patient List</h2>
      </div>

      {/* Search */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search patients..."
          className="pl-10 rounded-xl bg-secondary border-0"
        />
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {filters.map((f) => (
          <button
            key={f.id}
            onClick={() => setRiskFilter(f.id)}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              riskFilter === f.id
                ? "gradient-maternal text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-muted"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Patient Cards */}
      {filtered.length === 0 ? (
        <div className="bg-card rounded-2xl p-12 border border-border text-center">
          <Users className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No patients found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => (
            <div key={p.id} className="bg-card rounded-2xl border border-border p-4">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-11 h-11 rounded-full bg-secondary flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.dueDate ? `Due: ${new Date(p.dueDate).toLocaleDateString()}` : ""}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-[10px] font-semibold uppercase ${riskBadge(p.riskLevel)}`}>
                  {p.riskLevel} risk
                </span>
              </div>

              {p.symptoms.length > 0 && (
                <div className="bg-[hsl(var(--maternal-amber-light))] rounded-xl p-3 mb-3">
                  <p className="text-xs font-medium text-[hsl(var(--maternal-amber))] mb-1.5">Recent Symptoms:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {p.symptoms.map((s, i) => (
                      <span key={i} className="px-2 py-0.5 bg-card rounded-lg text-xs text-[hsl(var(--maternal-amber))] border border-[hsl(var(--maternal-amber))]/10">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 mb-3">
                <div className="flex-1 bg-secondary rounded-xl p-2.5">
                  <p className="text-[10px] text-muted-foreground">Last Check-in</p>
                  <p className="text-sm font-semibold text-foreground">{p.lastCheckinAgo || "N/A"}</p>
                </div>
                <div className="flex-1 bg-secondary rounded-xl p-2.5">
                  <p className="text-[10px] text-muted-foreground">Wellbeing</p>
                  <p className={`text-sm font-semibold ${
                    (p.wellbeingScore ?? 0) <= 2 ? "text-destructive" :
                    (p.wellbeingScore ?? 0) <= 3 ? "text-[hsl(var(--maternal-amber))]" : "text-accent"
                  }`}>
                    {p.wellbeingScore !== null ? `${p.wellbeingScore}/5` : "—"}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                {onViewDetails ? (
                  <>
                    <Button
                      onClick={() => onViewDetails(p.patientDbId || p.id, p.patientUserId, p.name)}
                      className={`flex-1 rounded-xl ${p.riskLevel !== "low" ? "gradient-maternal text-primary-foreground" : ""}`}
                      variant={p.riskLevel === "low" ? "outline" : "default"}
                    >
                      <Eye className="h-4 w-4 mr-2" /> View Details
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => onChat(p.patientUserId, p.name)}
                      className="rounded-xl shrink-0"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </Button>
                  </>
                ) : (
                  <>
                    {p.riskLevel !== "low" ? (
                      <Button
                        onClick={() => onChat(p.patientUserId, p.name)}
                        className="flex-1 gradient-maternal text-primary-foreground rounded-xl"
                      >
                        <Stethoscope className="h-4 w-4 mr-2" /> Review
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        onClick={() => onChat(p.patientUserId, p.name)}
                        className="flex-1 rounded-xl"
                      >
                        <Eye className="h-4 w-4 mr-2" /> View Details
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => onChat(p.patientUserId, p.name)}
                      className="rounded-xl shrink-0"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
