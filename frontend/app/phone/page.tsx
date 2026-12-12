"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PillButton } from "@/components/PillButton";

export default function PhonePage() {
  const router = useRouter();
  const [useName, setUseName] = useState(false);
  const [code, setCode] = useState("+91");
  const [value, setValue] = useState("");

  const valid = useName ? value.trim().length >= 3 : value.length >= 10;

  function onNext(e: React.FormEvent) {
    e.preventDefault();
    const username = useName ? value.trim() : `${code}${value}`;
    sessionStorage.setItem("signal_username", username);
    router.push("/otp");
  }

  function switchMode() {
    setUseName(!useName);
    setValue("");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 pb-10 pt-20">
      <h1 className="text-4xl font-normal">{useName ? "Username" : "Phone number"}</h1>
      <p className="mt-6 text-lg text-sg-muted">
        {useName
          ? "Enter a username to sign in or register."
          : "You will receive a verification code. Carrier rates may apply."}
      </p>
    <p className="mt-3 text-sm text-sg-link">
        Demo: tap &quot;Register without number&quot; and use username demo.
      </p>

      <form onSubmit={onNext} className="flex flex-1 flex-col">
        <div className="mt-10 flex gap-4">
          {!useName && (
            <select
              aria-label="Country code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="rounded-t-lg border-b-2 border-sg-muted bg-sg-input px-3 outline-none"
            >
              <option>+91</option>
              <option>+1</option>
              <option>+44</option>
            </select>
          )}
          <label className="min-w-0 flex-1 rounded-t-lg border-b-2 border-sg-muted bg-sg-input px-4 py-2 focus-within:border-sg-link">
            <span className="block text-sm text-sg-link">
              {useName ? "Username" : "Phone number"}
            </span>
            <input
              autoFocus
              inputMode={useName ? "text" : "numeric"}
              value={value}
              onChange={(e) =>
                setValue(useName ? e.target.value : e.target.value.replace(/\D/g, ""))
              }
              className="w-full bg-transparent py-1 text-lg outline-none"
            />
          </label>
        </div>

        <div className="mt-auto flex items-center justify-between pt-10">
          <button type="button" onClick={switchMode} className="font-medium text-sg-link">
            {useName ? "Use phone number" : "Register without number"}
          </button>
          <PillButton type="submit" disabled={!valid}>
            Next
          </PillButton>
        </div>
      </form>
    </main>
  );
}