import { Home, ClipboardCheck, MessageCircle, Sparkles, User, Stethoscope } from "lucide-react";

const tabs = [
  { id: "home", icon: Home, label: "Home" },
  { id: "checkin", icon: ClipboardCheck, label: "Check-in" },
  { id: "chat", icon: Stethoscope, label: "My Doctor" },
  { id: "community", icon: MessageCircle, label: "Community" },
  { id: "ai", icon: Sparkles, label: "Ask AI" },
  { id: "profile", icon: User, label: "Profile" },
];

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function BottomNav({ activeTab, setActiveTab }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border px-2 py-2 z-50">
      <div className="max-w-md mx-auto flex justify-around">
        {tabs.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl transition-colors ${
              activeTab === id
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="h-5 w-5" />
            <span className="text-[10px] font-medium">{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
