"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Puck, type Data, type Viewports } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import { puckConfig } from "@/lib/puck-config";
import { puckOverrides } from "../../puck-overrides";

const viewports: Viewports = [
  { width: 375, height: "auto", icon: "Smartphone", label: "Mobile" },
  { width: 768, height: "auto", icon: "Tablet", label: "Tablet" },
  { width: 1200, height: "auto", icon: "Monitor", label: "Desktop" },
];

type Status = "saved" | "saving" | "dirty";

export function VariantEditor({
  slug,
  variantId,
  label: initialLabel,
  weight: initialWeight,
  published: initialPublished,
  initialData,
}: {
  slug: string;
  variantId: string;
  label: string;
  weight: number;
  published: boolean;
  initialData: Data;
}) {
  const [status, setStatus] = useState<Status>("saved");
  const [label, setLabel] = useState(initialLabel);
  const [weight, setWeight] = useState(initialWeight);
  const [published, setPublished] = useState(initialPublished);
  const [pending, setPending] = useState(false);

  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveContent = useCallback(
    async (data: Data) => {
      setStatus("saving");
      const res = await fetch(`/api/pages/${slug}/variants/${variantId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: data }),
      });
      setStatus(res.ok ? "saved" : "dirty");
    },
    [slug, variantId]
  );

  const onChange = useCallback(
    (data: Data) => {
      setStatus("dirty");
      if (debounce.current) clearTimeout(debounce.current);
      debounce.current = setTimeout(() => saveContent(data), 800);
    },
    [saveContent]
  );

  useEffect(() => {
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, []);

  const patchMeta = async (data: { label?: string; weight?: number; published?: boolean }) => {
    setPending(true);
    const res = await fetch(`/api/pages/${slug}/variants/${variantId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    setPending(false);
    return res.ok;
  };

  const togglePublish = async () => {
    const ok = await patchMeta({ published: !published });
    if (ok) setPublished((p) => !p);
  };

  const commitLabel = async () => {
    if (label !== initialLabel) await patchMeta({ label });
  };
  const commitWeight = async () => {
    if (weight !== initialWeight) await patchMeta({ weight });
  };

  const statusLabel =
    status === "saving"
      ? "Saving variant…"
      : status === "dirty"
      ? "Unsaved changes"
      : "Saved";

  return (
    <>
      <div className="studio-bar">
        <Link
          href={`/studio/${slug}/variants`}
          style={{
            fontSize: 13,
            textDecoration: "none",
            color: "var(--on-surface-variant)",
          }}
        >
          ← Experiments
        </Link>
        <span style={{ color: "var(--on-surface-dim)" }}>·</span>
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onBlur={commitLabel}
          style={{
            padding: "4px 8px",
            fontSize: 14,
            fontWeight: 600,
            background: "transparent",
            border: "1px dashed var(--outline-variant)",
            borderRadius: 4,
            minWidth: 160,
          }}
        />
        <span className="slug">/{slug} · variant</span>
        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            color: "var(--on-surface-variant)",
          }}
        >
          Weight
          <input
            type="number"
            min={0}
            max={100}
            value={weight}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (Number.isFinite(n)) setWeight(n);
            }}
            onBlur={commitWeight}
            style={{
              width: 54,
              padding: "3px 6px",
              border: "1px solid var(--outline-variant)",
              borderRadius: 4,
              fontSize: 13,
            }}
          />
          %
        </label>
        <span
          className="status"
          data-status={status}
          style={{
            color: status === "saved" ? "var(--primary)" : "var(--on-surface-variant)",
          }}
        >
          {statusLabel}
        </span>
        <button
          type="button"
          className={published ? "btn btn-ghost" : "publish"}
          disabled={pending}
          onClick={togglePublish}
          title={
            published
              ? "Stop serving this variant to visitors"
              : "Start serving this variant to bucketed visitors"
          }
        >
          {pending ? "…" : published ? "● Live — Pause" : "○ Draft — Go live"}
        </button>
      </div>
      <Puck
        config={puckConfig}
        data={initialData}
        onChange={onChange}
        viewports={viewports}
        overrides={puckOverrides}
      />
    </>
  );
}
