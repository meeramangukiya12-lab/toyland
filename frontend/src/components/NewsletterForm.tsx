"use client";

import { useState, type FormEvent } from "react";
import { useToast } from "@/context/toast";
import { api, errorMessage } from "@/lib/api";

export function NewsletterForm() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "done">("idle");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setStatus("saving");
    try {
      const res = await api<{ message: string }>("/api/newsletter", { method: "POST", body: { email } });
      toast.show(res.message, "success", "💌");
      setStatus("done");
      setEmail("");
    } catch (error) {
      toast.show(errorMessage(error), "error");
      setStatus("idle");
    }
  }

  if (status === "done") {
    return <p className="newsletter-done">💌 You&apos;re on the list! Watch your inbox for toy news and treats.</p>;
  }

  return (
    <form className="newsletter-form" onSubmit={submit}>
      <label className="sr-only" htmlFor="newsletter-email">
        Email address
      </label>
      <input
        id="newsletter-email"
        type="email"
        required
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button type="submit" className="btn btn-secondary" disabled={status === "saving"}>
        {status === "saving" ? "Joining…" : "Join the fun"}
      </button>
    </form>
  );
}
