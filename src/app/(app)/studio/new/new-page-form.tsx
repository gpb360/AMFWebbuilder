"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\/\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function NewPageForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEditedManually, setSlugEditedManually] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function onTitleChange(value: string) {
    setTitle(value);
    if (!slugEditedManually) setSlug(slugify(value));
  }

  function onSlugChange(value: string) {
    setSlug(slugify(value));
    setSlugEditedManually(true);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !slug.trim()) {
      setError("Title and slug are both required.");
      return;
    }

    setPending(true);
    const res = await fetch("/api/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, title }),
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => ({ error: "create failed" }))) as {
        error?: string;
      };
      setError(body.error ?? "Could not create page.");
      setPending(false);
      return;
    }

    router.push(`/studio/${slug}`);
  }

  const fieldStyle: React.CSSProperties = {
    width: "100%",
    padding: "12px 14px",
    background: "var(--surface-lowest)",
    border: "1px solid var(--outline-variant)",
    borderRadius: "var(--radius-md)",
    fontSize: 16,
    fontFamily: "inherit",
  };

  return (
    <form onSubmit={onSubmit}>
      <label
        htmlFor="title"
        style={{
          display: "block",
          fontSize: 13,
          fontWeight: 600,
          marginBottom: 6,
        }}
      >
        Page title
      </label>
      <input
        id="title"
        type="text"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        placeholder="About CarDoor"
        autoFocus
        style={{ ...fieldStyle, marginBottom: 16 }}
      />

      <label
        htmlFor="slug"
        style={{
          display: "block",
          fontSize: 13,
          fontWeight: 600,
          marginBottom: 6,
        }}
      >
        URL slug
      </label>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 0,
          marginBottom: 4,
        }}
      >
        <span
          style={{
            padding: "12px 10px",
            background: "var(--surface-low)",
            border: "1px solid var(--outline-variant)",
            borderRight: 0,
            borderRadius: "var(--radius-md) 0 0 var(--radius-md)",
            fontSize: 15,
            color: "var(--on-surface-variant)",
            fontFamily: "ui-monospace, monospace",
          }}
        >
          /
        </span>
        <input
          id="slug"
          type="text"
          value={slug}
          onChange={(e) => onSlugChange(e.target.value)}
          placeholder="about"
          style={{
            ...fieldStyle,
            borderRadius: "0 var(--radius-md) var(--radius-md) 0",
            fontFamily: "ui-monospace, monospace",
          }}
        />
      </div>
      <p style={{ fontSize: 12, color: "var(--on-surface-dim)", marginBottom: 20 }}>
        Lowercase letters, numbers, hyphens, and forward slashes only.
      </p>

      {error && (
        <div
          style={{
            color: "var(--secondary)",
            fontSize: 14,
            marginBottom: 16,
            padding: "10px 12px",
            background: "rgba(184, 0, 73, 0.08)",
            borderRadius: "var(--radius-sm)",
          }}
        >
          {error}
        </div>
      )}

      <div style={{ display: "flex", gap: 12 }}>
        <button
          type="submit"
          disabled={pending}
          className="btn btn-primary"
          style={{ flex: 1, justifyContent: "center" }}
        >
          {pending ? "Creating…" : "Create page"}
        </button>
        <Link href="/studio" className="btn btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}
