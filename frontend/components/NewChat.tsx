"use client";

import { SquarePen, X } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";

export function NewChat({ onOpen }: { onOpen: (conversationId: number) => void }) {
  const [open, setOpen] = useState(false);
  const [contacts, setContacts] = useState<User[]>([]);
  const [username, setUsername] = useState("");
  const [isGroup, setIsGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [picked, setPicked] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const shown = contacts.filter((c) =>
    `${c.display_name} ${c.username}`.toLowerCase().includes(search.toLowerCase())
  );

  // Run an API call and show its error message if it fails
  async function run(action: () => Promise<void>) {
    try {
      setError("");
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  function show() {
    setOpen(true);
    setIsGroup(false);
    setPicked([]);
    setGroupName("");
    setSearch("");
    run(async () => setContacts(await api.contacts()));
  }

  function finish(id: number) {
    setOpen(false);
    onOpen(id);
  }

  function addContact(e: React.FormEvent) {
    e.preventDefault();
    run(async () => {
      await api.addContact(username.trim());
      setUsername("");
      setContacts(await api.contacts());
    });
  }

  function pick(id: number) {
    if (!isGroup) {
      run(async () => finish((await api.openDirect(id)).id));
      return;
    }
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  }

  return (
    <>
      <button onClick={show} aria-label="New chat">
        <SquarePen className="h-5 w-5 text-sg-muted" />
      </button>

      {open && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-4">
          <div className="flex max-h-[80vh] w-full max-w-sm flex-col gap-3 rounded-2xl bg-sg-surface p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {isGroup ? "New group" : "New message"}
              </h2>
              <button onClick={() => setOpen(false)} aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>

            {isGroup ? (
              <input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Group name"
                className="rounded-lg bg-sg-input px-3 py-2 outline-none"
              />
            ) : (
              <>
                <form onSubmit={addContact} className="flex gap-2">
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Add by username or phone"
                    className="min-w-0 flex-1 rounded-lg bg-sg-input px-3 py-2 outline-none"
                  />
                  <button
                    disabled={!username.trim()}
                    className="rounded-lg bg-sg-blue px-3 text-white disabled:opacity-40"
                  >
                    Add
                  </button>
                </form>
                <button onClick={() => setIsGroup(true)} className="text-left text-sg-link">
                  + New group
                </button>
              </>
            )}

            {error && <p className="text-sm text-sg-badge">{error}</p>}

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contacts"
              className="rounded-lg bg-sg-input px-3 py-2 outline-none"
            />

            <ul className="min-h-0 overflow-y-auto">
              {shown.map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => pick(c.id)}
                    className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-white/5"
                  >
                    <Avatar name={c.display_name} color={c.avatar_color} size={36} />
                    <span className="flex-1">{c.display_name}</span>
                    {isGroup && (
                      <input type="checkbox" readOnly checked={picked.includes(c.id)} />
                    )}
                  </button>
                </li>
              ))}
            </ul>

            {isGroup && (
              <button
                disabled={!groupName.trim() || picked.length === 0}
                onClick={() =>
                  run(async () =>
                    finish((await api.createGroup(groupName.trim(), picked)).id)
                  )
                }
                className="rounded-full bg-sg-blue py-2 text-white disabled:opacity-40"
              >
                Create group
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}