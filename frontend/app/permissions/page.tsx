"use client";

import { Bell, Phone, UserCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { PillButton } from "@/components/PillButton";

const ITEMS = [
  {
    icon: Bell,
    color: "text-yellow-300",
    title: "Notifications",
    text: "Get notified when new messages arrive.",
  },
  {
    icon: UserCircle,
    color: "text-sg-link",
    title: "Contacts",
    text: "Find people you know. Your contacts are encrypted and not visible to the Signal service.",
  },
  {
    icon: Phone,
    color: "text-sg-link",
    title: "Phone calls",
    text: "Make registering easier and enable additional calling features.",
  },
];

export default function PermissionsPage() {
  const router = useRouter();

  async function onNext() {
    try {
      if ("Notification" in window) await Notification.requestPermission();
    } catch {
      /* permission prompt is optional, ignore failures */
    }
    router.push("/phone");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 pb-10 pt-16">
      <h1 className="text-4xl font-normal">Allow permissions</h1>
      <p className="mt-6 text-lg text-sg-muted">
        To help you message people you know, Signal will request these
        permissions.
      </p>

      <ul className="mt-12 flex flex-col gap-10">
        {ITEMS.map(({ icon: Icon, color, title, text }) => (
          <li key={title} className="flex gap-5">
            <Icon className={`mt-1 h-10 w-10 shrink-0 ${color}`} />
            <div>
              <h2 className="text-lg font-semibold">{title}</h2>
              <p className="text-lg text-sg-muted">{text}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex items-center justify-end gap-2 pt-10">
        <PillButton variant="ghost" onClick={() => router.push("/phone")}>
          Not now
        </PillButton>
        <PillButton onClick={onNext}>Next</PillButton>
      </div>
    </main>
  );
}