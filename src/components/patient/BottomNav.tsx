import { Home, ClipboardCheck, MessageCircle, BookOpen, Pill } from "lucide-react";

const tabs = [
  { id: "home", icon: Home, label: "Home" },
  { id: "checkin", icon: ClipboardCheck, label: "Check-in" },
  { id: "community", icon: MessageCircle, label: "Community" },
  { id: "learn", icon: BookOpen, label: "Learn" },
  { id: "meds", icon: Pill, label: "Meds" },
];

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function BottomNav({ activeTab, setActiveTab }: BottomNavProps) {
  // Map sub-tabs to their parent tab for highlighting
  const getParentTab = (tab: string) => {
    if (["checkin", "vitals"].includes(tab)) return "checkin";
    if (["community"].includes(tab)) return "community";
    if (["learn", "ai"].includes(tab)) return "learn";
    if (["meds", "medication"].includes(tab)) return "meds";
    if (["home", "chat", "profile", "appointments", "rewards", "subscription"].includes(tab)) return "home";
    return "home";
  };

  const activeParent = getParentTab(activeTab);

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-lg border-t border-border z-50 safe-area-bottom shadow-[0_-2px_10px_-3px_rgba(0,0,0,0.08)]">
      <div className="patient-container-inner flex justify-around py-1.5 px-1">
        {tabs.map(({ id, icon: Icon, label }) => {
          const isActive = activeParent === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all min-w-0 active:scale-90 ${
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <div className={`relative ${isActive ? "scale-110" : ""} transition-transform`}>
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 2} />
                {isActive && (
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary" />
                )}
              </div>
              <span className={`text-[10px] leading-tight ${isActive ? "font-semibold" : "font-medium"}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
