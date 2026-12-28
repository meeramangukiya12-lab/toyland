"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/context/auth";
import { useToast } from "@/context/toast";
import { errorMessage } from "@/lib/api";

function safeNext(next?: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
}

export function AuthForm({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const router = useRouter();
  const { user, ready, login, register } = useAuth();
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const destination = safeNext(next);
  const isLogin = mode === "login";

  useEffect(() => {
    if (ready && user) router.replace(destination);
  }, [ready, user, destination, router]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const signedIn = isLogin ? await login(email, password) : await register(name, email, password);
      toast.show(isLogin ? `Welcome back, ${signedIn.name.split(" ")[0]}!` : "Your account is ready. Let's play!", "success", "👋");
      router.replace(destination);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const switchHref = `${isLogin ? "/register" : "/login"}${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <div className="auth-shell">
      <div className="auth-art" aria-hidden>
        <span className="auth-bubble b1">🧸</span>
        <span className="auth-bubble b2">🎈</span>
        <span className="auth-bubble b3">🚀</span>
        <span className="auth-bubble b4">🧩</span>
        <div className="auth-art-copy">
          <h2>{isLogin ? "Welcome back, friend!" : "Join the fun!"}</h2>
          <p>
            {isLogin
              ? "Sign in to check out faster, track your orders and review the toys you love."
              : "Create a free account to track orders, save addresses and share reviews."}
          </p>
        </div>
      </div>

      <form className="auth-form" onSubmit={submit}>
        <h1>{isLogin ? "Sign in" : "Create account"}</h1>
        <p className="muted">
          {isLogin ? "New to ToyLand? " : "Already have an account? "}
          <Link href={switchHref}>{isLogin ? "Create an account" : "Sign in"}</Link>
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        {!isLogin && (
          <label className="field">
            <span>Your name</span>
            <input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
        )}
        <label className="field">
          <span>Email</span>
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            required
            type="password"
            minLength={isLogin ? 1 : 6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isLogin ? "current-password" : "new-password"}
          />
          {!isLogin && <small className="muted">At least 6 characters.</small>}
        </label>

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
          {busy ? "Just a sec…" : isLogin ? "Sign in" : "Create my account"}
        </button>

        {isLogin && (
          <p className="demo-hint">
            🧪 Demo customer: <code>customer@toyland.com</code> / <code>Customer@123</code>
          </p>
        )}
      </form>
    </div>
  );
}
