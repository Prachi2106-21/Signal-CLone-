"use client";

import { GalleryVerticalEnd, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/chats", label: "Chats", icon: MessageCircle },
  { href: "/calls", label: "Calls", icon: Phone },
  { href: "/stories", label: "Stories", icon: GalleryVerticalEnd },
];

export function BottomNav() {
  const path = usePathname();

  return (
    <nav className="flex justify-around bg-sg-surface py-3">
      {TABS.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} className="flex flex-col items-center gap-1 text-sm">
          <span className={`rounded-full px-5 py-1 ${path === href ? "bg-sg-button" : ""}`}>
            <Icon className="h-5 w-5" />
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}