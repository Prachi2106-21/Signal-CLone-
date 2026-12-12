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
  // Unsent messages have a negative temporary id and stay at the bottom
  const order = (m: Message) => (m.id < 0 ? Number.MAX_SAFE_INTEGER : m.id);
  return [...byId.values()].sort((x, y) => order(x) - order(y));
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

  const [toast, setToast] = useState("");

  // Hide the new-message popup after 3 seconds
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const { send, connected } = useSocket(!!user, handleEvent);

  function handleEvent(e: ServerEvent) {
    if (e.type === "message_new") {
      const m = e.message;
      if (m.conversation_id === selectedId) {
        setMessages((prev) => merge(prev, [m]));
        if (m.sender_id !== user?.id) {
          send({ type: "read", conversation_id: selectedId });
        }
      } else if (m.sender_id !== user?.id) {
        setToast(`${m.sender_name}: ${m.body}`);
      }
      setVersion((v) => v + 1);
    } else if (e.type === "message_ack") {
      // The server saved it: swap the temporary id for the real one
      setMessages((prev) =>
        prev.map((m) =>
          String(m.id) === e.temp_id ? { ...m, id: e.message_id, status: "sent" } : m
        )
      );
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

  // Show the message at once with a clock, then send it
  function sendMessage(conversationId: number, body: string, replyToId?: number) {
    const tempId = -Date.now();
    const sent = send({
      type: "message",
      conversation_id: conversationId,
      body,
      reply_to_id: replyToId,
      temp_id: String(tempId),
    });
    if (!sent) return false;
    const original = messages.find((m) => m.id === replyToId);
    const pending: Message = {
      id: tempId,
      conversation_id: conversationId,
      sender_id: user!.id,
      sender_name: user!.display_name,
      body,
      reply_to: original
        ? { id: original.id, body: original.body, sender_id: original.sender_id }
        : null,
      created_at: new Date().toISOString(),
      status: "sending",
      reactions: [],
    };
    setMessages((prev) => [...prev, pending]);
    return true;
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
            onSend={(body, replyToId) => sendMessage(selected.id, body, replyToId)}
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
      {toast && (
        <p
          role="status"
          className="fixed right-4 top-4 z-30 max-w-xs truncate rounded-xl bg-sg-surface px-4 py-3 text-sm shadow-lg"
        >
          {toast}
        </p>
      )}
    </main>
  );
}