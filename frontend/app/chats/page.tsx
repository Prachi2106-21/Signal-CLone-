"use client";

import { LogOut, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { BottomNav } from "@/components/BottomNav";
import { ChatPane } from "@/components/ChatPane";
import { ConversationList } from "@/components/ConversationList";
import { NewChat } from "@/components/NewChat";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import type { Conversation, Message } from "@/lib/types";
import { useSocket, type ServerEvent } from "@/lib/useSocket";

// Combine two message lists without duplicates, oldest first
function merge(a: Message[], b: Message[]) {
  const byId = new Map([...a, ...b].map((m) => [m.id, m]));
  return [...byId.values()].sort((x, y) => x.id - y.id);
}

export default function ChatsPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [items, setItems] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [version, setVersion] = useState(0); // bump to reload the chat list
  const [error, setError] = useState("");
  const [typing, setTyping] = useState<Record<number, string>>({});
  const [presence, setPresence] = useState<
    Record<number, { online: boolean; last_seen: string | null }>
  >({});

  const { send, connected } = useSocket(!!user, handleEvent);

  function handleEvent(e: ServerEvent) {
    if (e.type === "message_new") {
      const m = e.message;
      if (m.conversation_id === selectedId) {
        setMessages((prev) => merge(prev, [m]));
        if (m.sender_id !== user?.id) {
          send({ type: "read", conversation_id: selectedId });
        }
      }
      setVersion((v) => v + 1);
    } else if (e.type === "message_status") {
      setMessages((prev) =>
        prev.map((m) => (m.id === e.message_id ? { ...m, status: e.status } : m))
      );
    } else if (e.type === "typing") {
      setTyping((prev) => ({
        ...prev,
        [e.conversation_id]: e.is_typing ? e.name : "",
      }));
    } else if (e.type === "reaction") {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === e.message_id ? { ...m, reactions: e.reactions } : m
        )
      );
    } else if (e.type === "presence") {
      setPresence((prev) => ({
        ...prev,
        [e.user_id]: { online: e.online, last_seen: e.last_seen },
      }));
    } else if (e.type === "error") {
      setError(e.detail);
    }
  }

  useEffect(() => {
    if (!loading && !user) router.replace("/welcome");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      api
        .conversations(query)
        .then((data) => {
          setItems(data);
          setError("");
        })
        .catch(() => setError("Could not load chats"));
    }, 250);
    return () => clearTimeout(timer);
  }, [user, query, version, connected]);

  // Load history when a chat is opened (and again after a reconnect)
  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    api
      .messages(selectedId)
      .then((data) => {
        if (cancelled) return;
        setMessages((prev) => merge(data, prev));
        send({ type: "read", conversation_id: selectedId });
      })
      .catch(() => setError("Could not load messages"));
    return () => {
      cancelled = true;
    };
  }, [selectedId, connected, send]);

  if (!user) return null;

  const selected = items.find((c) => c.id === selectedId);

  function openChat(id: number) {
    if (id === selectedId) return;
    setMessages([]);
    setSelectedId(id);
    setItems((prev) => prev.map((c) => (c.id === id ? { ...c, unread_count: 0 } : c)));
  }

  return (
    <main className="flex h-dvh">
      <aside
        className={`w-full flex-col border-r border-white/10 md:flex md:w-[380px] ${
          selected ? "hidden" : "flex"
        }`}
      >
        <header className="flex items-center gap-3 p-4">
          <Link href="/settings" aria-label="Settings">
            <Avatar name={user.display_name} color={user.avatar_color} size={36} />
          </Link>
          <h1 className="flex-1 text-xl font-semibold">Signal</h1>
          <NewChat
            onOpen={(id) => {
              setQuery("");
              openChat(id);
              setVersion((v) => v + 1);
            }}
          />
          <button onClick={logout} aria-label="Log out">
            <LogOut className="h-5 w-5 text-sg-muted" />
          </button>
        </header>

        <div className="mx-4 mb-2 flex items-center gap-2 rounded-lg bg-sg-input px-3">
          <Search className="h-4 w-4 text-sg-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="w-full bg-transparent py-2 outline-none"
          />
        </div>

        {error && <p className="px-4 text-sm text-sg-badge">{error}</p>}

        <div className="flex-1 overflow-y-auto">
          <ConversationList items={items} selectedId={selectedId} onSelect={openChat} />
        </div>

        <BottomNav />
      </aside>

      <section
        className={`min-h-0 flex-1 flex-col ${selected ? "flex" : "hidden md:flex"}`}
      >
        {selected ? (
          <ChatPane
            key={selected.id}
            conversation={selected}
            messages={messages}
            userId={user.id}
            onSend={(body, replyToId) =>
              send({
                type: "message",
                conversation_id: selected.id,
                body,
                reply_to_id: replyToId,
              })
            }
            onBack={() => setSelectedId(null)}
            onChanged={() => setVersion((v) => v + 1)}
            onReact={(messageId, emoji) =>
              api
                .react(selected.id, messageId, emoji)
                .catch(() => setError("Could not react"))
            }
            typingName={typing[selected.id]}
            onTyping={(isTyping) =>
              send({ type: "typing", conversation_id: selected.id, is_typing: isTyping })
            }
            presence={
              selected.other_user
                ? presence[selected.other_user.id] ?? {
                    online: selected.other_user.online,
                    last_seen: selected.other_user.last_seen,
                  }
                : undefined
            }
          />
        ) : (
          <p className="m-auto text-sg-muted">Select a chat to start messaging</p>
        )}
      </section>
    </main>
  );
}