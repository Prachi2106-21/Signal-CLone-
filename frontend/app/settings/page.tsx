"use client";

import { Bell, Laptop, Lock, Palette } from "lucide-react";
import { PlaceholderScreen } from "@/components/PlaceholderScreen";

export default function SettingsPage() {
  return (
    <PlaceholderScreen
      title="Settings"
      rows={[
        { icon: Lock, title: "Privacy", text: "Read receipts, blocked users" },
        { icon: Bell, title: "Notifications", text: "Sounds and alerts" },
        { icon: Palette, title: "Appearance", text: "Theme and chat color" },
        { icon: Laptop, title: "Linked devices", text: "Use Signal on a computer" },
      ]}
    />
  );
}