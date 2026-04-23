"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type VariantRow = {
  id: string;
  label: string;
  weight: number;
  publishedAt: string | null;
  createdAt: string;
  impressions: number;
  conversions: number;
};

type ControlStats = {
  impressions: number;
  conversions: number;
};

type Props = {
  slug: string;
  hasPublishedPage: boolean;
  initialVariants: VariantRow[];
  control: ControlStats;
};

/**
 * Heuristic signal classification — NOT a real p-value calculation. We
 * tell the user as much in the UI.
 */
function signalFor(
  impressions: number,
  lift: number | null
): { label: string; tone: string } {
  if (impressions < 500) return { label: "too early", tone: "#9aa4ae" };
  if (impressions < 2000) return { label: "weak", tone: "#c47d00" };
  if (lift === null) return { label: "n/a", tone: "#9aa4ae" };
  const absLift = Math.abs(lift);
  if (impressions >= 5000 && absLift >= 15) return { label: "strong", tone: "#1e8a3c" };
  if (absLift >= 20) return { label: "promising", tone: "#1e8a3c" };
  return { label: "weak", tone: "#c47d00" };
}

function rate(impressions: number, conversions: number): number {
  if (impressions === 0) return 0;
  return (conversions / impressions) * 100;
}

export function VariantsDashboard({
  slug,
  hasPublishedPage,
  initialVariants,
  control,
}: Props) {
  const router = useRouter();
  const [variants, setVariants] = useState(initialVariants);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const refresh = () => startTransition(() => router.refresh());

  const createVariant = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/pages/${slug}/variants`, { method: "POST" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? "Could not create variant");
      }
      const created = (await res.json()) as { id: string };
      router.push(`/studio/${slug}/variants/${created.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create variant");
    } finally {
      setBusy(false);
    }
  };

  const setWeight = async (id: string, weight: number) => {
    setVariants((prev) =>
      prev.map((v) => (v.id === id ? { ...v, weight } : v))
    );
    await fetch(`/api/pages/${slug}/variants/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ weight }),
    });
  };

  const togglePublished = async (id: string, currentlyPublished: boolean) => {
    const res = await fetch(`/api/pages/${slug}/variants/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ published: !currentlyPublished }),
    });
    if (res.ok) refresh();
  };

  const deleteVariant = async (id: string, label: string) => {
    if (!confirm(`Delete variant "${label}"? Its analytics will also be deleted.`)) return;
    const res = await fetch(`/api/pages/${slug}/variants/${id}`, { method: "DELETE" });
    if (res.ok) {
      setVariants((prev) => prev.filter((v) => v.id !== id));
      refresh();
    }
  };

  const promote = async (id: string, label: string) => {
    if (
      !confirm(
        `Promote "${label}" to the live page? This replaces the current /\${slug} with this variant and deletes ALL other variants for this page.`
      )
    )
      return;
    setBusy(true);
    const res = await fetch(
      `/api/pages/${slug}/variants/${id}/promote`,
      { method: "POST" }
    );
    setBusy(false);
    if (res.ok) {
      setVariants([]);
      refresh();
    } else {
      setError("Promote failed");
    }
  };

  const livePublished = variants.filter((v) => v.publishedAt && v.weight > 0);
  const hasActiveExperiment = livePublished.length > 0;
  const variantWeightSum = livePublished.reduce((s, v) => s + v.weight, 0);
  const computedControlWeight = Math.max(0, 100 - variantWeightSum);

  // In Philosophy B the *control* (page.publishedData) is always the
  // baseline for lift — not the first variant.
  const controlRate = rate(control.impressions, control.conversions);
  const totalImpressions =
    variants.reduce((s, v) => s + v.impressions, 0) + control.impressions;

  return (
    <>
      <div
        style={{
          padding: 18,
          background: "var(--surface-lowest)",
          borderRadius: 12,
          marginBottom: 20,
          display: "flex",
          gap: 20,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", gap: 28, flexWrap: "wrap" }}>
          <Stat label="Variants" value={variants.length} />
          <Stat label="Live right now" value={livePublished.length} />
          <Stat label="Total impressions" value={totalImpressions.toLocaleString()} />
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || !hasPublishedPage}
          onClick={createVariant}
          title={
            !hasPublishedPage
              ? "Publish the page at least once before creating variants"
              : "Create a new variant seeded from your current draft"
          }
        >
          {busy ? "Creating…" : "+ New variant"}
        </button>
      </div>

      {!hasPublishedPage && (
        <div
          style={{
            padding: 14,
            background: "rgba(196, 125, 0, 0.08)",
            color: "#8a5700",
            fontSize: 13,
            borderRadius: 8,
            marginBottom: 16,
          }}
        >
          Publish this page at least once before creating variants — we need
          a live control to compare against.
        </div>
      )}

      {error && (
        <div
          style={{
            padding: 10,
            background: "rgba(184, 0, 73, 0.08)",
            color: "var(--secondary)",
            fontSize: 13,
            borderRadius: 8,
            marginBottom: 16,
          }}
        >
          {error}
        </div>
      )}

      {variants.length === 0 ? (
        <div
          style={{
            padding: "32px 24px",
            textAlign: "center",
            background: "var(--surface-lowest)",
            borderRadius: 12,
            color: "var(--on-surface-variant)",
          }}
        >
          <div style={{ fontSize: 15, marginBottom: 6 }}>No experiments yet.</div>
          <div style={{ fontSize: 13, color: "var(--on-surface-dim)" }}>
            Click <strong>+ New variant</strong> to split-test a different
            version of this page.
          </div>
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "separate",
              borderSpacing: 0,
              fontSize: 13,
            }}
          >
            <thead>
              <tr style={{ textAlign: "left" }}>
                <Th>Variant</Th>
                <Th>Status</Th>
                <Th>Weight</Th>
                <Th align="right">Impressions</Th>
                <Th align="right">Conversions</Th>
                <Th align="right">Rate</Th>
                <Th align="right">Lift</Th>
                <Th>Signal</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderTop: "1px solid var(--outline-variant)", background: "rgba(0, 104, 96, 0.03)" }}>
                <Td>
                  <Link
                    href={`/studio/${slug}`}
                    style={{
                      color: "inherit",
                      textDecoration: "none",
                      fontWeight: 600,
                    }}
                    title="The currently-published page (edit it in the main studio editor)"
                  >
                    Control (original page)
                  </Link>
                  <span
                    style={{
                      marginLeft: 8,
                      fontSize: 10,
                      padding: "1px 6px",
                      background: "var(--primary)",
                      borderRadius: 10,
                      color: "white",
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                    }}
                  >
                    A
                  </span>
                </Td>
                <Td>
                  <span
                    style={{
                      fontSize: 11,
                      color: hasActiveExperiment ? "var(--primary)" : "var(--on-surface-dim)",
                      padding: "3px 10px",
                    }}
                  >
                    {hasActiveExperiment ? "● Live" : "○ No experiment"}
                  </span>
                </Td>
                <Td>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color:
                        computedControlWeight === 0 && hasActiveExperiment
                          ? "#c47d00"
                          : "inherit",
                    }}
                    title={
                      computedControlWeight === 0 && hasActiveExperiment
                        ? "Variants sum to 100% or more — control is starved of traffic."
                        : "Auto-computed: 100% minus the sum of variant weights"
                    }
                  >
                    {computedControlWeight}%
                  </span>
                </Td>
                <Td align="right">{control.impressions.toLocaleString()}</Td>
                <Td align="right">{control.conversions.toLocaleString()}</Td>
                <Td align="right">{controlRate.toFixed(2)}%</Td>
                <Td align="right">
                  <span style={{ color: "var(--on-surface-dim)" }}>baseline</span>
                </Td>
                <Td>
                  <span style={{ color: "var(--on-surface-dim)", fontSize: 11 }}>—</span>
                </Td>
                <Td>
                  <span style={{ color: "var(--on-surface-dim)", fontSize: 11 }}>
                    (edit via main editor)
                  </span>
                </Td>
              </tr>
              {variants.map((v) => {
                const r = rate(v.impressions, v.conversions);
                const lift =
                  controlRate === 0
                    ? null
                    : ((r - controlRate) / controlRate) * 100;
                const sig = signalFor(v.impressions, lift);
                return (
                  <tr key={v.id} style={{ borderTop: "1px solid var(--outline-variant)" }}>
                    <Td>
                      <Link
                        href={`/studio/${slug}/variants/${v.id}`}
                        style={{
                          color: "inherit",
                          textDecoration: "none",
                          fontWeight: 600,
                        }}
                      >
                        {v.label}
                      </Link>
                    </Td>
                    <Td>
                      <button
                        type="button"
                        onClick={() => togglePublished(v.id, Boolean(v.publishedAt))}
                        className="btn btn-ghost"
                        style={{
                          fontSize: 11,
                          padding: "3px 10px",
                          color: v.publishedAt ? "var(--primary)" : "var(--on-surface-dim)",
                        }}
                      >
                        {v.publishedAt ? "● Live" : "○ Draft"}
                      </button>
                    </Td>
                    <Td>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={v.weight}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          if (Number.isFinite(n)) setWeight(v.id, n);
                        }}
                        style={{
                          width: 60,
                          padding: "4px 6px",
                          border: "1px solid var(--outline-variant)",
                          borderRadius: 6,
                          fontSize: 13,
                        }}
                      />
                      <span
                        style={{ marginLeft: 4, color: "var(--on-surface-dim)" }}
                      >
                        %
                      </span>
                    </Td>
                    <Td align="right">{v.impressions.toLocaleString()}</Td>
                    <Td align="right">{v.conversions.toLocaleString()}</Td>
                    <Td align="right">{r.toFixed(2)}%</Td>
                    <Td align="right">
                      {lift === null ? (
                        <span style={{ color: "var(--on-surface-dim)" }}>—</span>
                      ) : (
                        <span
                          style={{
                            color: lift > 0 ? "#1e8a3c" : lift < 0 ? "#c0392b" : "inherit",
                            fontWeight: 600,
                          }}
                        >
                          {lift > 0 ? "+" : ""}
                          {lift.toFixed(1)}%
                        </span>
                      )}
                    </Td>
                    <Td>
                      <span
                        style={{
                          fontSize: 10,
                          padding: "2px 8px",
                          borderRadius: 10,
                          background: `${sig.tone}22`,
                          color: sig.tone,
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.08em",
                        }}
                      >
                        {sig.label}
                      </span>
                    </Td>
                    <Td>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ fontSize: 11, padding: "4px 8px" }}
                          disabled={busy}
                          onClick={() => promote(v.id, v.label)}
                          title="Replace the live page (Control) with this variant and end the experiment"
                        >
                          Promote
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ fontSize: 11, padding: "4px 8px", color: "var(--secondary)" }}
                          onClick={() => deleteVariant(v.id, v.label)}
                        >
                          Delete
                        </button>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div
        style={{
          marginTop: 20,
          fontSize: 12,
          color: "var(--on-surface-dim)",
          lineHeight: 1.5,
        }}
      >
        <strong>Signal</strong> is heuristic, not a statistical p-value.
        Use it to spot obvious winners — but commit only when differences
        hold across &gt;5,000 impressions and multiple days.
        {isPending && <em> · refreshing…</em>}
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "var(--on-surface-dim)",
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, marginTop: 2 }}>{value}</div>
    </div>
  );
}

function Th({ children, align = "left" }: { children: React.ReactNode; align?: "left" | "right" }) {
  return (
    <th
      style={{
        padding: "8px 10px",
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: "var(--on-surface-dim)",
        textAlign: align,
      }}
    >
      {children}
    </th>
  );
}

function Td({ children, align = "left" }: { children: React.ReactNode; align?: "left" | "right" }) {
  return (
    <td
      style={{
        padding: "10px",
        textAlign: align,
        verticalAlign: "middle",
      }}
    >
      {children}
    </td>
  );
}
