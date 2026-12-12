"use client";

import { Link2 } from "lucide-react";
import { PlaceholderScreen } from "@/components/PlaceholderScreen";

export default function CallsPage() {
  return (
    <PlaceholderScreen
      title="Calls"
      rows={[{ icon: Link2, title: "Create a Call Link", text: "Share a link for a Signal call" }]}
    />
  );
}