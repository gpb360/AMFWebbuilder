"use client";

import { useRef, useState } from "react";

type Mode = "upload" | "url";

function looksLikeImageUrl(value: string): boolean {
  try {
    const u = new URL(value);
    if (!["http:", "https:", "data:"].includes(u.protocol)) return false;
    return true;
  } catch {
    return false;
  }
}

export function ImageField({
  value,
  onChange,
}: {
  value?: string;
  onChange: (v: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Default to URL mode if the current value is a full http(s):// URL (external),
  // upload mode if it's a local /uploads/ path or empty.
  const initialMode: Mode =
    value && /^https?:\/\//i.test(value) ? "url" : "upload";
  const [mode, setMode] = useState<Mode>(initialMode);

  // Separate draft state for the URL text field so typing doesn't spam-save.
  const [urlDraft, setUrlDraft] = useState(value ?? "");

  async function upload(file: File) {
    setUploading(true);
    setError(null);
    const fd = new FormData();
    fd.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || `upload failed (${res.status})`);
        return;
      }
      const body = (await res.json()) as { url: string };
      onChange(body.url);
      setUrlDraft(body.url);
    } catch (e) {
      setError("upload failed: " + (e instanceof Error ? e.message : "unknown"));
    } finally {
      setUploading(false);
    }
  }

  function commitUrl() {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      onChange("");
      setError(null);
      return;
    }
    if (!looksLikeImageUrl(trimmed)) {
      setError("Not a valid URL. Must start with http://, https://, or data:.");
      return;
    }
    setError(null);
    onChange(trimmed);
  }

  const tabButtonStyle = (active: boolean): React.CSSProperties => ({
    flex: 1,
    padding: "6px 10px",
    background: active ? "#fff" : "transparent",
    color: active ? "#0f1419" : "#6c757d",
    border: 0,
    borderRadius: 5,
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
    boxShadow: active ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
  });

  return (
    <div>
      {/* Mode toggle */}
      <div
        style={{
          display: "flex",
          padding: 2,
          background: "#f1f3f5",
          borderRadius: 6,
          marginBottom: 10,
        }}
      >
        <button
          type="button"
          style={tabButtonStyle(mode === "upload")}
          onClick={() => setMode("upload")}
        >
          Upload
        </button>
        <button
          type="button"
          style={tabButtonStyle(mode === "url")}
          onClick={() => {
            setUrlDraft(value ?? "");
            setMode("url");
          }}
        >
          Paste URL
        </button>
      </div>

      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {/* Shared preview thumbnail */}
        {value ? (
          <div
            style={{
              width: 56,
              height: 40,
              backgroundImage: `url(${value})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundColor: "#f1f3f5",
              borderRadius: 6,
              border: "1px solid #e3e5e8",
              flexShrink: 0,
            }}
          />
        ) : (
          <div
            style={{
              width: 56,
              height: 40,
              background: "#f1f3f5",
              borderRadius: 6,
              border: "1px dashed #d0d4d9",
              fontSize: 10,
              color: "#6c757d",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            none
          </div>
        )}

        {mode === "upload" && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload(f);
                if (inputRef.current) inputRef.current.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              style={{
                padding: "6px 12px",
                fontSize: 12,
                fontWeight: 600,
                border: "1px solid #e3e5e8",
                borderRadius: 6,
                background: "#fff",
                cursor: uploading ? "default" : "pointer",
                color: "#0f1419",
              }}
            >
              {uploading ? "Uploading…" : value ? "Replace" : "Upload"}
            </button>
            {value && !uploading && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setUrlDraft("");
                }}
                style={{
                  padding: "6px 8px",
                  fontSize: 11,
                  border: 0,
                  background: "transparent",
                  color: "#6c757d",
                  cursor: "pointer",
                }}
              >
                remove
              </button>
            )}
          </>
        )}

        {mode === "url" && (
          <input
            type="url"
            placeholder="https://example.com/image.jpg"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onBlur={commitUrl}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitUrl();
              }
            }}
            style={{
              flex: 1,
              padding: "6px 10px",
              border: "1px solid #e3e5e8",
              borderRadius: 6,
              fontFamily: "ui-monospace, monospace",
              fontSize: 12,
            }}
          />
        )}
      </div>

      {error && (
        <div style={{ color: "#b80049", fontSize: 11, marginTop: 6 }}>
          {error}
        </div>
      )}
      {value && !error && (
        <div
          style={{
            fontSize: 10,
            fontFamily: "ui-monospace, monospace",
            color: "#6c757d",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            marginTop: 4,
          }}
          title={value}
        >
          {value}
        </div>
      )}
    </div>
  );
}
