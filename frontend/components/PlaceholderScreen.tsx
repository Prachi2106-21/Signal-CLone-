"use client";

import { ArrowLeft, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { BottomNav } from "@/components/BottomNav";

export function PlaceholderScreen({
  title,
  rows,
}: {
  title: string;
  rows: { icon: LucideIcon; title: string; text: string }[];
}) {
  const [toast, setToast] = useState("");

  function comingSoon(name: string) {
    setToast(`${name}: Coming Soon`);
    setTimeout(() => setToast(""), 2000);
  }

  return (
    <main className="mx-auto flex h-dvh max-w-md flex-col">
      <header className="flex items-center gap-4 p-4">
        <Link href="/chats" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-semibold">{title}</h1>
      </header>

      <div className="flex-1 overflow-y-auto">
        {rows.map(({ icon: Icon, title, text }) => (
          <button
            key={title}
            onClick={() => comingSoon(title)}
            className="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-white/5"
          >
            <span className="rounded-full bg-sg-button p-3">
              <Icon className="h-5 w-5" />
            </span>
            <span>
              <span className="block">{title}</span>
              <span className="block text-sm text-sg-muted">{text}</span>
            </span>
          </button>
        ))}
      </div>

      {toast && (
        <p role="status" className="mx-4 mb-3 rounded-lg bg-sg-input px-4 py-3 text-sm">
          {toast}
        </p>
      )}
      <BottomNav />
    </main>
  );
}