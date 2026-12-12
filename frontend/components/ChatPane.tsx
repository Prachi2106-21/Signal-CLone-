"use client";

import {
  ArrowLeft,
  Check,
  CheckCheck,
  Clock,
  CornerUpLeft,
  Send,
  SmilePlus,
  X,
} from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { GroupInfo } from "@/components/GroupInfo";
import { presenceText } from "@/lib/presence";
import type { Conversation, Message } from "@/lib/types";

const EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

// "Today", "Yesterday" or a date, shown between days
function dayLabel(iso: string) {
  const day = new Date(iso).toDateString();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (day === new Date().toDateString()) return "Today";
  if (day === yesterday.toDateString()) return "Yesterday";
  return new Date(iso).toLocaleDateString([], {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function ChatPane({
  conversation,
  messages,
  userId,
  onSend,
  onBack,
  typingName,
  onTyping,
  onChanged,
  onReact,
  presence,
}: {
  conversation: Conversation;
  messages: Message[];
  userId: number;
  onSend: (body: string, replyToId?: number) => boolean;
  onBack: () => void;
  typingName?: string;
  onTyping: (isTyping: boolean) => void;
  onChanged: () => void;
  onReact: (messageId: number, emoji: string) => void;
  presence?: { online: boolean; last_seen: string | null };
}) {
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [pickerFor, setPickerFor] = useState<number | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    bottom.current?.scrollIntoView();
  }, [messages.length]);

  // Name shown on a quoted message
  function senderName(id: number) {
    if (id === userId) return "You";
    return conversation.members.find((m) => m.id === id)?.display_name ?? "Unknown";
  }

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
    if (body && onSend(body, replyTo?.id)) {
      setDraft("");
      setReplyTo(null);
      clearTimeout(stopTimer.current);
      onTyping(false);
    }
  }

  // [["👍", 2], ["❤️", 1]]: how many people used each emoji on a message
  function reactionCounts(m: Message) {
    const counts = new Map<string, number>();
    for (const r of m.reactions ?? []) {
      counts.set(r.emoji, (counts.get(r.emoji) ?? 0) + 1);
    }
    return [...counts.entries()];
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
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">{conversation.title}</h2>
          <p className="truncate text-xs text-sg-muted">
            {conversation.type === "group"
              ? `${conversation.members.length} members`
              : presence
                ? presenceText(presence.online, presence.last_seen)
                : ""}
          </p>
        </div>
        {conversation.type === "group" && (
          <GroupInfo conversation={conversation} userId={userId} onChanged={onChanged} />
        )}
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4">
        <p className="mx-auto mb-3 rounded-lg bg-sg-surface px-3 py-2 text-center text-xs text-sg-muted">
          🔒 Messages are end-to-end encrypted (simulated in this demo)
        </p>
        {messages.map((m, i) => {
          const newDay =
            i === 0 || dayLabel(messages[i - 1].created_at) !== dayLabel(m.created_at);
          const mine = m.sender_id === userId;
          const counts = reactionCounts(m);
          const myEmoji = m.reactions?.find((r) => r.user_id === userId)?.emoji;
          return (
            <Fragment key={m.id}>
              {newDay && (
                <p className="my-2 text-center text-xs font-semibold text-sg-muted">
                  {dayLabel(m.created_at)}
                </p>
              )}
            <div
              className={`group flex max-w-full items-center gap-2 ${
                mine ? "flex-row-reverse self-end" : "self-start"
              }`}
            >
              <div
                className={`max-w-[75%] rounded-2xl px-3 py-2 ${
                  mine ? "bg-sg-blue text-white" : "bg-sg-bubble-in"
                }`}
              >
                {!mine && conversation.type === "group" && (
                  <p className="text-xs font-semibold text-sg-link">{m.sender_name}</p>
                )}
                {m.reply_to && (
                  <div className="mb-1 rounded-lg border-l-4 border-white/60 bg-black/20 px-2 py-1 text-sm">
                    <p className="font-semibold">{senderName(m.reply_to.sender_id)}</p>
                    <p className="line-clamp-2 opacity-80">{m.reply_to.body}</p>
                  </div>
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
                {counts.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {counts.map(([emoji, n]) => (
                      <button
                        key={emoji}
                        onClick={() => onReact(m.id, emoji)}
                        className={`rounded-full px-2 text-sm ${
                          myEmoji === emoji ? "bg-white/30" : "bg-black/25"
                        }`}
                      >
                        {emoji} {n > 1 ? n : ""}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {m.id > 0 && (
                <>
                <button
                  onClick={() => setReplyTo(m)}
                  aria-label="Reply"
                  className="text-sg-muted md:opacity-0 md:group-hover:opacity-100"
                >
                  <CornerUpLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setPickerFor(pickerFor === m.id ? null : m.id)}
                  aria-label="React"
                  className="text-sg-muted md:opacity-0 md:group-hover:opacity-100"
                >
                  <SmilePlus className="h-4 w-4" />
                </button>
                </>
              )}
              {pickerFor === m.id && (
                <div className="flex gap-1 rounded-full bg-sg-surface px-2 py-1">
                  {EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => {
                        onReact(m.id, emoji);
                        setPickerFor(null);
                      }}
                      className="text-lg hover:scale-125"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
            </Fragment>
          );
        })}
        <div ref={bottom} />
      </div>

      {typingName && (
        <p className="px-4 text-sm italic text-sg-muted">{typingName} is typing...</p>
      )}

      {replyTo && (
        <div className="mx-3 flex items-center gap-3 rounded-lg border-l-4 border-sg-blue bg-sg-input px-3 py-2">
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold">Reply to {senderName(replyTo.sender_id)}</p>
            <p className="truncate text-sg-muted">{replyTo.body}</p>
          </div>
          <button onClick={() => setReplyTo(null)} aria-label="Cancel reply">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <form onSubmit={submit} className="flex items-center gap-2 p-3">
        <input
          autoFocus
          value={draft}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onBack()}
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