"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DeletePageButton({
  slug,
  title,
}: {
  slug: string;
  title: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isProtected = slug === "home";

  async function onDelete() {
    if (isProtected) return;
    const ok = window.confirm(
      `Delete "${title}" (/${slug})?\n\nThis removes the page and its published content. Not reversible.`
    );
    if (!ok) return;

    setPending(true);
    setError(null);
    const res = await fetch(`/api/pages/${slug}`, { method: "DELETE" });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? "delete failed");
      setPending(false);
      return;
    }
    router.refresh();
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      {error && (
        <span style={{ color: "var(--secondary)", fontSize: 12 }}>{error}</span>
      )}
      <button
        type="button"
        onClick={onDelete}
        disabled={pending || isProtected}
        title={
          isProtected
            ? "The home page can't be deleted."
            : `Delete /${slug}`
        }
        style={{
          padding: "6px 10px",
          border: "1px solid var(--outline-variant)",
          borderRadius: 6,
          background: "transparent",
          color: isProtected ? "var(--on-surface-dim)" : "var(--secondary)",
          fontSize: 12,
          fontWeight: 600,
          cursor: isProtected || pending ? "default" : "pointer",
          opacity: isProtected ? 0.5 : 1,
        }}
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
    </div>
  );
}
