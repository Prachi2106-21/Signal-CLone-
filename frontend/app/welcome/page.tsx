"use client";

import { useRouter } from "next/navigation";
import { PillButton } from "@/components/PillButton";

// Original placeholder artwork (simple shapes, not Signal's illustration)
function WelcomeArt() {
  return (
    <svg viewBox="0 0 240 240" className="h-56 w-56" aria-hidden>
      <rect x="40" y="20" width="110" height="190" rx="18" fill="#2c5a8a" stroke="#fff" strokeWidth="6" />
      <circle cx="95" cy="80" r="22" fill="#c98a5e" />
      <path d="M55 190 Q95 110 135 190 Z" fill="#cc3d0b" />
      <circle cx="190" cy="130" r="16" fill="#a8734c" />
      <path d="M170 210 L175 150 L205 150 L210 210 Z" fill="#d6204a" />
    </svg>
  );
}

export default function WelcomePage() {
  const router = useRouter();

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 pb-10 pt-12">
      <div className="flex flex-1 items-center justify-center">
        <WelcomeArt />
      </div>

      <h1 className="mt-6 text-center text-4xl font-normal leading-tight">
        Take privacy with you. Be yourself in every message.
      </h1>

      <p className="mt-14 text-center text-sg-muted">
        Signal is a 501c3 nonprofit
        <br />
        Terms &amp; Privacy Policy
      </p>

      <div className="mt-8 flex flex-col gap-3">
        <PillButton onClick={() => router.push("/permissions")}>
          Continue
        </PillButton>
        <PillButton variant="secondary">Restore or transfer</PillButton>
      </div>
    </main>
  );
}