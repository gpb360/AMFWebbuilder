"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Puck, type Data, type Viewports } from "@measured/puck";
import "@measured/puck/puck.css";
import { puckConfig } from "@/lib/puck-config";
import { puckOverrides } from "./puck-overrides";

const viewports: Viewports = [
  { width: 375, height: "auto", icon: "Smartphone", label: "Mobile" },
  { width: 768, height: "auto", icon: "Tablet", label: "Tablet" },
  { width: 1200, height: "auto", icon: "Monitor", label: "Desktop" },
];

type Status = "saved" | "saving" | "dirty";

export function Editor({
  slug,
  title,
  initialData,
  publishedAt,
}: {
  slug: string;
  title: string;
  initialData: Data;
  publishedAt: string | null;
}) {
  const [status, setStatus] = useState<Status>("saved");
  const [lastPublish, setLastPublish] = useState(publishedAt);
  const [publishing, setPublishing] = useState(false);
  const [hasUnpublished, setHasUnpublished] = useState(false);

  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestData = useRef<Data>(initialData);

  const saveDraft = useCallback(
    async (data: Data) => {
      setStatus("saving");
      const res = await fetch(`/api/pages/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftData: data }),
      });
      setStatus(res.ok ? "saved" : "dirty");
    },
    [slug]
  );

  const onChange = useCallback(
    (data: Data) => {
      latestData.current = data;
      setStatus("dirty");
      setHasUnpublished(true);
      if (debounce.current) clearTimeout(debounce.current);
      debounce.current = setTimeout(() => saveDraft(data), 800);
    },
    [saveDraft]
  );

  const publishNow = useCallback(
    async (data: Data) => {
      setPublishing(true);
      try {
        // Flush any pending debounced draft save first.
        if (debounce.current) {
          clearTimeout(debounce.current);
          debounce.current = null;
        }
        await saveDraft(data);
        const res = await fetch(`/api/pages/${slug}/publish`, { method: "POST" });
        if (res.ok) {
          const body = (await res.json()) as { publishedAt: string };
          setLastPublish(body.publishedAt);
          setHasUnpublished(false);
        }
      } finally {
        setPublishing(false);
      }
    },
    [slug, saveDraft]
  );

  useEffect(() => {
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, []);

  const publicPath = slug === "home" ? "/" : `/${slug}`;

  const signOut = async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    window.location.href = "/studio/signin";
  };

  const statusLabel =
    status === "saving"
      ? "Saving draft…"
      : status === "dirty"
      ? "Unsaved draft"
      : hasUnpublished
      ? "Draft saved · not yet live"
      : "Draft saved · live";

  return (
    <>
      <div className="studio-bar">
        <strong>{title}</strong>
        <span className="slug">/{slug}</span>
        {lastPublish && (
          <span className="slug" title={lastPublish}>
            · last published {new Date(lastPublish).toLocaleString()}
          </span>
        )}
        <span
          className="status"
          data-status={status}
          data-unpublished={hasUnpublished ? "true" : "false"}
        >
          {statusLabel}
        </span>
        <a href={publicPath} target="_blank" rel="noreferrer">
          View live ↗
        </a>
        <a href="/studio/blocks" target="_blank" rel="noreferrer">
          Block gallery ↗
        </a>
        <button type="button" className="signout" onClick={signOut}>
          Sign out
        </button>
        <button
          type="button"
          className="publish"
          disabled={publishing || (!hasUnpublished && status === "saved")}
          onClick={() => publishNow(latestData.current)}
          title={
            hasUnpublished
              ? "Make the current draft live on the public page"
              : "Draft matches the live page — nothing to publish"
          }
        >
          {publishing
            ? "Publishing…"
            : hasUnpublished
            ? "Publish to live"
            : "Published"}
        </button>
      </div>
      <Puck
        config={puckConfig}
        data={initialData}
        onChange={onChange}
        onPublish={publishNow}
        viewports={viewports}
        overrides={puckOverrides}
      />
    </>
  );
}
