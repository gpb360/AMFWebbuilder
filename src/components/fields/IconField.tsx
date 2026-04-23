"use client";

import { useMemo, useState } from "react";
import { ICON_COMPONENTS, ICON_NAMES, resolveIcon } from "@/lib/icon-library";

export function IconField({
  value,
  onChange,
}: {
  value?: string;
  onChange: (v: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const Selected = resolveIcon(value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ICON_NAMES;
    return ICON_NAMES.filter((n) => n.toLowerCase().includes(q));
  }, [query]);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((x) => !x)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 10px",
          width: "100%",
          border: "1px solid #e3e5e8",
          borderRadius: 6,
          background: "#fff",
          cursor: "pointer",
          fontFamily: "inherit",
          fontSize: 13,
          color: "#0f1419",
          textAlign: "left",
        }}
      >
        <span
          style={{
            width: 28,
            height: 28,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 6,
            background: "#f1f3f5",
            flexShrink: 0,
          }}
        >
          {Selected ? (
            <Selected size={18} strokeWidth={1.75} />
          ) : (
            <span style={{ fontSize: 11, color: "#6c757d" }}>?</span>
          )}
        </span>
        <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 12 }}>
          {value || "(pick an icon)"}
        </span>
        <span style={{ marginLeft: "auto", fontSize: 10, color: "#6c757d" }}>
          {open ? "close" : "browse"}
        </span>
      </button>

      {open && (
        <div
          style={{
            marginTop: 8,
            padding: 10,
            border: "1px solid #e3e5e8",
            borderRadius: 6,
            background: "#fff",
          }}
        >
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search icons…"
            autoFocus
            style={{
              width: "100%",
              padding: "8px 10px",
              border: "1px solid #e3e5e8",
              borderRadius: 6,
              fontSize: 13,
              marginBottom: 10,
              fontFamily: "inherit",
            }}
          />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(6, 1fr)",
              gap: 4,
              maxHeight: 260,
              overflowY: "auto",
            }}
          >
            {filtered.map((name) => {
              const Icon = ICON_COMPONENTS[name];
              const active = name === value;
              return (
                <button
                  key={name}
                  type="button"
                  title={name}
                  onClick={() => {
                    onChange(name);
                    setOpen(false);
                  }}
                  style={{
                    aspectRatio: "1 / 1",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: active ? "1.5px solid #006860" : "1px solid transparent",
                    background: active ? "rgba(0,104,96,0.08)" : "transparent",
                    borderRadius: 6,
                    cursor: "pointer",
                    color: active ? "#006860" : "#0f1419",
                  }}
                >
                  <Icon size={18} strokeWidth={1.75} />
                </button>
              );
            })}
          </div>
          {filtered.length === 0 && (
            <div style={{ fontSize: 12, color: "#6c757d", padding: "8px 4px" }}>
              No icons match &ldquo;{query}&rdquo;.
            </div>
          )}
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              style={{
                marginTop: 8,
                padding: "4px 8px",
                fontSize: 11,
                border: 0,
                background: "transparent",
                color: "#6c757d",
                cursor: "pointer",
              }}
            >
              clear selection
            </button>
          )}
        </div>
      )}
    </div>
  );
}
