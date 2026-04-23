"use client";

import { useState, type FormEvent } from "react";

export default function SignInPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);

    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;
    const next = params?.get("next") ?? "/studio";

    const res = await fetch("/api/auth/signin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    setPending(false);

    if (res.ok) {
      window.location.href = next;
      return;
    }
    setError("Wrong password.");
  }

  return (
    <main style={{ maxWidth: 380, margin: "120px auto", padding: "0 24px" }}>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Studio sign-in</h1>
      <p style={{ color: "var(--on-surface-variant)", marginBottom: 28 }}>
        Marketers only. Ask your admin for the studio password.
      </p>
      <form onSubmit={onSubmit}>
        <label
          htmlFor="pw"
          style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 8 }}
        >
          Password
        </label>
        <input
          id="pw"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
          required
          style={{
            width: "100%",
            padding: "12px 14px",
            background: "var(--surface-lowest)",
            border: "1px solid var(--outline-variant)",
            borderRadius: "var(--radius-md)",
            fontSize: 16,
            marginBottom: 16,
            fontFamily: "inherit",
          }}
        />
        {error && (
          <div
            style={{
              color: "var(--secondary)",
              fontSize: 14,
              marginBottom: 14,
            }}
          >
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={pending}
          className="btn btn-primary"
          style={{ width: "100%", justifyContent: "center" }}
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
