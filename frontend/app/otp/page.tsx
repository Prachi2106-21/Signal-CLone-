"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PillButton } from "@/components/PillButton";
import { useAuth } from "@/context/AuthContext";

export default function OtpPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onVerify(e: React.FormEvent) {
    e.preventDefault();
    const username = sessionStorage.getItem("signal_username");
    if (!username) return router.replace("/phone");

    setBusy(true);
    setError("");
    try {
    await login(username, otp, username);
      router.replace("/profile");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 pb-10 pt-16">
      <h1 className="text-4xl font-normal">Verification code</h1>
      <p className="mt-6 text-lg text-sg-muted">
        Demo app: use the code 123456.
      </p>

      <form onSubmit={onVerify} className="flex flex-1 flex-col">
        <input
          autoFocus
          inputMode="numeric"
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          placeholder="••••••"
          className="mt-10 rounded-t-lg border-b-2 border-sg-muted bg-sg-input px-4 py-4 text-center text-2xl tracking-[0.5em] outline-none focus:border-sg-link"
        />
        {error && <p className="mt-3 text-sg-badge">{error}</p>}
        <div className="mt-auto flex justify-end pt-10">
          <PillButton type="submit" disabled={otp.length !== 6 || busy}>
            {busy ? "Verifying..." : "Verify"}
          </PillButton>
        </div>
      </form>
    </main>
  );
}