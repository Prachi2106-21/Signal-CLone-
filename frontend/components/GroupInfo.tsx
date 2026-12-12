"use client";

import { Info, X } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/api";
import type { Conversation, User } from "@/lib/types";

export function GroupInfo({
  conversation,
  userId,
  onChanged,
}: {
  conversation: Conversation;
  userId: number;
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [contacts, setContacts] = useState<User[]>([]);
  const [error, setError] = useState("");

  const isAdmin = conversation.members.some(
    (m) => m.id === userId && m.role === "admin"
  );
  const others = contacts.filter(
    (c) => !conversation.members.some((m) => m.id === c.id)
  );

  async function run(action: () => Promise<unknown>) {
    try {
      setError("");
      await action();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  function show() {
    setOpen(true);
    setError("");
    api.contacts().then(setContacts).catch(() => setError("Could not load contacts"));
  }

  return (
    <>
      <button onClick={show} aria-label="Group info">
        <Info className="h-5 w-5 text-sg-muted" />
      </button>

      {open && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-4">
          <div className="flex max-h-[80vh] w-full max-w-sm flex-col gap-3 overflow-y-auto rounded-2xl bg-sg-surface p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{conversation.title}</h2>
              <button onClick={() => setOpen(false)} aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && <p className="text-sm text-sg-badge">{error}</p>}

            <p className="text-sm text-sg-muted">{conversation.members.length} members</p>
            {conversation.members.map((m) => (
              <div key={m.id} className="flex items-center gap-3">
                <Avatar name={m.display_name} color={m.avatar_color} size={36} />
                <span className="flex-1">
                  {m.id === userId ? "You" : m.display_name}
                  {m.role === "admin" && (
                    <span className="ml-2 text-xs text-sg-muted">Admin</span>
                  )}
                </span>
                {isAdmin && m.id !== userId && (
                  <button
                    onClick={() => run(() => api.removeMember(conversation.id, m.id))}
                    className="text-sm text-sg-badge"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}

            {isAdmin && others.length > 0 && (
              <>
                <p className="text-sm text-sg-muted">Add members</p>
                {others.map((c) => (
                  <div key={c.id} className="flex items-center gap-3">
                    <Avatar name={c.display_name} color={c.avatar_color} size={36} />
                    <span className="flex-1">{c.display_name}</span>
                    <button
                      onClick={() => run(() => api.addMember(conversation.id, c.id))}
                      className="text-sm text-sg-link"
                    >
                      Add
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}