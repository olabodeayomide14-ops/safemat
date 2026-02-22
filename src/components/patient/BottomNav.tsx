import { Home, ClipboardCheck, Stethoscope, MessageCircle, Sparkles, User, Activity } from "lucide-react";

const tabs = [
  { id: "home", icon: Home, label: "Home" },
  { id: "checkin", icon: ClipboardCheck, label: "Check-in" },
  { id: "vitals", icon: Activity, label: "Vitals" },
  { id: "chat", icon: Stethoscope, label: "Dr/Midwife" },
  { id: "community", icon: MessageCircle, label: "Mamas" },
  { id: "ai", icon: Sparkles, label: "Ask AI" },
  { id: "profile", icon: User, label: "Me" },
];

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function BottomNav({ activeTab, setActiveTab }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-md border-t border-border px-1 py-1.5 z-50">
      <div className="max-w-md mx-auto flex justify-around">
        {tabs.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex flex-col items-center gap-0.5 px-1.5 py-1 rounded-xl transition-all ${
              activeTab === id
                ? "text-primary scale-105"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className={`h-4.5 w-4.5 ${activeTab === id ? "h-5 w-5" : "h-4 w-4"}`} />
            <span className="text-[9px] font-medium">{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
