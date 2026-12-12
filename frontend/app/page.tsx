"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";

// Entry point: send logged-in users to the app, everyone else to onboarding
export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    router.replace(user ? "/chats" : "/welcome");
  }, [user, loading, router]);

  return null;
}