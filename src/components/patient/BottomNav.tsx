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
    <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-lg border-t border-border z-50">
      <div className="max-w-md mx-auto flex justify-around py-1.5 px-1">
        {tabs.map(({ id, icon: Icon, label }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl transition-all min-w-0 ${
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <div className={`relative ${isActive ? "scale-110" : ""} transition-transform`}>
                <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.5 : 2} />
                {isActive && (
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary" />
                )}
              </div>
              <span className={`text-[9px] leading-tight ${isActive ? "font-semibold" : "font-medium"}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
