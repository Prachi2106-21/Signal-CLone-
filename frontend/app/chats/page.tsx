"use client";

import { LogOut, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { ConversationList } from "@/components/ConversationList";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import type { Conversation } from "@/lib/types";

export default function ChatsPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [items, setItems] = useState<Conversation[]>([]);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && !user) router.replace("/welcome");
  }, [loading, user, router]);

  // Reload the list when the search text changes (with a small delay)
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
  }, [user, query]);

  if (!user) return null;

  const selected = items.find((c) => c.id === selectedId);

  return (
    <main className="flex h-dvh">
      <aside className="flex w-full flex-col border-r border-white/10 md:w-[380px]">
        <header className="flex items-center gap-3 p-4">
          <Avatar name={user.display_name} color={user.avatar_color} size={36} />
          <h1 className="flex-1 text-xl font-semibold">Signal</h1>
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
          <ConversationList items={items} selectedId={selectedId} onSelect={setSelectedId} />
        </div>
      </aside>

      <section className="hidden flex-1 items-center justify-center text-sg-muted md:flex">
        {selected ? `${selected.title}: chat pane coming next` : "Select a chat to start messaging"}
      </section>
    </main>
  );
}