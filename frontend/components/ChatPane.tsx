"use client";

import { ArrowLeft, Check, CheckCheck, Clock, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { GroupInfo } from "@/components/GroupInfo";
import type { Conversation, Message } from "@/lib/types";

export function ChatPane({
  conversation,
  messages,
  userId,
  onSend,
  onBack,
  typingName,
  onTyping,
  onChanged,
}: {
  conversation: Conversation;
  messages: Message[];
  userId: number;
  onSend: (body: string) => boolean;
  onBack: () => void;
  typingName?: string;
  onTyping: (isTyping: boolean) => void;
  onChanged: () => void;
}) {
  const [draft, setDraft] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    bottom.current?.scrollIntoView();
  }, [messages.length]);

  function handleChange(value: string) {
    setDraft(value);
    onTyping(true);
    // No key press for 1.5 seconds means the person stopped typing
    clearTimeout(stopTimer.current);
    stopTimer.current = setTimeout(() => onTyping(false), 1500);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (body && onSend(body)) {
      setDraft("");
      clearTimeout(stopTimer.current);
      onTyping(false);
    }
  }

  return (
    <>
      <header className="flex items-center gap-3 border-b border-white/10 p-3">
        <button onClick={onBack} aria-label="Back" className="md:hidden">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <Avatar
          name={conversation.title}
          color={conversation.other_user?.avatar_color ?? "#44485f"}
          size={36}
        />
        <h2 className="flex-1 font-semibold">{conversation.title}</h2>
        {conversation.type === "group" && (
          <GroupInfo conversation={conversation} userId={userId} onChanged={onChanged} />
        )}
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4">
        {messages.map((m) => {
          const mine = m.sender_id === userId;
          return (
            <div
              key={m.id}
              className={`max-w-[75%] rounded-2xl px-3 py-2 ${
                mine ? "self-end bg-sg-blue text-white" : "self-start bg-sg-bubble-in"
              }`}
            >
              {!mine && conversation.type === "group" && (
                <p className="text-xs font-semibold text-sg-link">{m.sender_name}</p>
              )}
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className="flex items-center justify-end gap-1 text-[11px] opacity-80">
                {new Date(m.created_at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                {mine && m.status === "sending" && <Clock className="h-3 w-3" />}
                {mine && m.status === "sent" && <Check className="h-3.5 w-3.5" />}
                {mine && m.status === "delivered" && <CheckCheck className="h-3.5 w-3.5" />}
                {mine && m.status === "read" && (
                  <CheckCheck className="h-3.5 w-3.5 text-cyan-200" />
                )}
              </p>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      {typingName && (
        <p className="px-4 text-sm italic text-sg-muted">{typingName} is typing...</p>
      )}

      <form onSubmit={submit} className="flex items-center gap-2 p-3">
        <input
          autoFocus
          value={draft}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Signal message"
          className="flex-1 rounded-full bg-sg-input px-4 py-2 outline-none"
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={!draft.trim()}
          className="rounded-full bg-sg-blue p-2 text-white disabled:opacity-40"
        >
          <Send className="h-5 w-5" />
        </button>
      </form>
    </>
  );
}