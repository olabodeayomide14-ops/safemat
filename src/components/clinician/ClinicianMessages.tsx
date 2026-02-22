import { MessageCircle } from "lucide-react";

interface RecentMessage {
  senderName: string;
  content: string;
  time: string;
  senderId: string;
}

interface Props {
  messages: RecentMessage[];
  onViewAll: () => void;
  onReply: (senderId: string, name: string) => void;
}

export function ClinicianMessages({ messages, onViewAll, onReply }: Props) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-display font-bold text-foreground">Recent Messages</h2>
        <button onClick={onViewAll} className="text-sm font-medium text-primary">View All</button>
      </div>

      {messages.length === 0 ? (
        <div className="bg-card rounded-2xl p-8 border border-border text-center">
          <MessageCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
          <p className="text-sm text-muted-foreground">No recent messages</p>
        </div>
      ) : (
        <div className="space-y-2">
          {messages.map((m, i) => (
            <button
              key={i}
              onClick={() => onReply(m.senderId, m.senderName)}
              className="w-full bg-card rounded-2xl border border-border p-4 flex items-start gap-3 text-left hover:bg-secondary/50 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <MessageCircle className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <p className="text-sm font-semibold text-foreground">{m.senderName}</p>
                  <span className="text-[10px] text-muted-foreground">{m.time}</span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">{m.content}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
