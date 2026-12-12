import { Avatar } from "@/components/Avatar";
import type { Conversation } from "@/lib/types";

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString([], { day: "numeric", month: "short" });
}

export function ConversationList({
  items,
  selectedId,
  onSelect,
}: {
  items: Conversation[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  if (items.length === 0) {
    return <p className="p-6 text-center text-sg-muted">No chats found.</p>;
  }

  return (
    <ul>
      {items.map((c) => (
        <li key={c.id}>
          <button
            onClick={() => onSelect(c.id)}
            className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-white/5 ${
              selectedId === c.id ? "bg-sg-surface" : ""
            }`}
          >
            <Avatar name={c.title} color={c.other_user?.avatar_color ?? "#44485f"} />
            <div className="min-w-0 flex-1">
              <div className="flex justify-between gap-2">
                <span className="truncate font-medium">{c.title}</span>
                {c.last_message && (
                  <span className="shrink-0 text-xs text-sg-muted">
                    {formatTime(c.last_message.created_at)}
                  </span>
                )}
              </div>
              <div className="flex justify-between gap-2">
                <span className="truncate text-sm text-sg-muted">
                  {c.type === "group" && c.last_message
                    ? `${c.last_message.sender_name}: `
                    : ""}
                  {c.last_message?.body ?? "No messages yet"}
                </span>
                {c.unread_count > 0 && (
                  <span className="shrink-0 rounded-full bg-sg-blue px-2 text-xs leading-5 text-white">
                    {c.unread_count}
                  </span>
                )}
              </div>
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
}