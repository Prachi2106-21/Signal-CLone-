"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PillButton } from "@/components/PillButton";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

const COLORS = ["#5951C8", "#3A76F0", "#0F8A6B", "#C2410C", "#BE185D", "#7C6A0A"];

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, setUser } = useAuth();
  const [name, setName] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && !user) router.replace("/welcome");
  }, [loading, user, router]);

  if (!user) return null;

  // Until the person edits a field, show the saved value
  const displayName = name ?? user.display_name;
  const avatarColor = color ?? user.avatar_color;

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    try {
      const updated = await api.updateMe({
        display_name: displayName.trim(),
        avatar_color: avatarColor,
      });
      setUser(updated);
      router.replace("/chats");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile");
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 pb-10 pt-16">
      <h1 className="text-4xl font-normal">Set up your profile</h1>

      <div
        className="mx-auto mt-10 flex h-24 w-24 items-center justify-center rounded-full text-4xl text-white"
        style={{ backgroundColor: avatarColor }}
      >
        {displayName.trim().charAt(0).toUpperCase() || "?"}
      </div>

      <div className="mt-6 flex justify-center gap-3">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Avatar color ${c}`}
            onClick={() => setColor(c)}
            className={`h-8 w-8 rounded-full ${avatarColor === c ? "ring-2 ring-white" : ""}`}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>

      <form onSubmit={onSave} className="flex flex-1 flex-col">
        <input
          value={displayName}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="mt-10 rounded-t-lg border-b-2 border-sg-muted bg-sg-input px-4 py-4 text-lg outline-none focus:border-sg-link"
        />
        {error && <p className="mt-3 text-sg-badge">{error}</p>}
        <div className="mt-auto flex justify-end pt-10">
          <PillButton type="submit" disabled={!displayName.trim()}>
            Finish
          </PillButton>
        </div>
      </form>
    </main>
  );
}