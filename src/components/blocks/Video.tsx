import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type VideoProps = {
  url: string;
  aspectRatio: "16/9" | "4/3" | "1/1" | "9/16" | "21/9";
  maxWidth: number;
  align: "left" | "center" | "right";
  appearance?: Appearance;
};

/** Convert a pasted YouTube / Vimeo URL into an embeddable URL. */
function toEmbedUrl(raw: string): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    const host = url.hostname.replace(/^www\./, "");

    if (host === "youtube.com" || host === "m.youtube.com") {
      if (url.pathname === "/watch") {
        const id = url.searchParams.get("v");
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      if (url.pathname.startsWith("/embed/")) return url.toString();
      if (url.pathname.startsWith("/shorts/")) {
        const id = url.pathname.split("/")[2];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
    }
    if (host === "youtu.be") {
      const id = url.pathname.replace(/^\//, "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === "vimeo.com") {
      const id = url.pathname.replace(/^\//, "").split("/")[0];
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
    if (host === "player.vimeo.com") return url.toString();
  } catch {
    return null;
  }
  return null;
}

export function Video({
  url,
  aspectRatio,
  maxWidth,
  align,
  appearance,
}: VideoProps) {
  const embed = toEmbedUrl(url);

  return (
    <div className="prim prim-video" style={appearanceStyle(appearance)}>
      <div className="prim-inner container" style={{ textAlign: align }}>
        <div
          className="prim-video-frame"
          style={{
            maxWidth: maxWidth > 0 ? `${maxWidth}px` : "100%",
            aspectRatio: aspectRatio || "16/9",
            margin: align === "center" ? "0 auto" : undefined,
            marginLeft: align === "right" ? "auto" : undefined,
            marginRight: align === "left" ? "auto" : undefined,
          }}
        >
          {embed ? (
            <iframe
              src={embed}
              title="Embedded video"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <div className="prim-video-placeholder">
              Paste a YouTube or Vimeo URL in the side panel
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
