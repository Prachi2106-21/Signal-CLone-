"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PillButton } from "@/components/PillButton";

export default function PhonePage() {
  const router = useRouter();
  const [value, setValue] = useState("");

  function onNext(e: React.FormEvent) {
    e.preventDefault();
    const input = value.trim();
    // Digits only means a phone number, so add the country code
    const username = /^\d+$/.test(input) ? `+91${input}` : input;
    sessionStorage.setItem("signal_username", username);
    router.push("/otp");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 pb-10 pt-16">
      <h1 className="text-4xl font-normal">Phone number</h1>
      <p className="mt-6 text-lg text-sg-muted">
        Enter your phone number or username to get started.
      </p>

      <form onSubmit={onNext} className="flex flex-1 flex-col">
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Phone number or username"
          className="mt-10 rounded-t-lg border-b-2 border-sg-muted bg-sg-input px-4 py-4 text-lg outline-none focus:border-sg-link"
        />
        <div className="mt-auto flex justify-end pt-10">
          <PillButton type="submit" disabled={value.trim().length < 3}>
            Next
          </PillButton>
        </div>
      </form>
    </main>
  );
}