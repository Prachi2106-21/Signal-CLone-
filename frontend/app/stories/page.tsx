"use client";

import { GalleryVerticalEnd } from "lucide-react";
import { PlaceholderScreen } from "@/components/PlaceholderScreen";

export default function StoriesPage() {
  return (
    <PlaceholderScreen
      title="Stories"
      rows={[{ icon: GalleryVerticalEnd, title: "My Story", text: "Tap to add" }]}
    />
  );
}