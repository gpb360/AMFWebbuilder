import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type ImageBlockProps = {
  src: string;
  alt: string;
  maxWidth: number;
  aspectRatio: "auto" | "16/9" | "4/3" | "1/1" | "4/5" | "21/9";
  rounded: number;
  align: "left" | "center" | "right";
  caption: string;
  appearance?: Appearance;
};

export function ImageBlock({
  src,
  alt,
  maxWidth,
  aspectRatio,
  rounded,
  align,
  caption,
  appearance,
}: ImageBlockProps) {
  const imgStyle: React.CSSProperties = {
    maxWidth: maxWidth > 0 ? `min(100%, ${maxWidth}px)` : "100%",
    height: "auto",
    borderRadius: `${rounded ?? 0}px`,
    display: "inline-block",
    verticalAlign: "top",
  };
  if (aspectRatio && aspectRatio !== "auto") {
    imgStyle.aspectRatio = aspectRatio;
    imgStyle.objectFit = "cover";
    imgStyle.width = maxWidth > 0 ? `${maxWidth}px` : "100%";
    imgStyle.height = "auto";
  }

  return (
    <div className="prim prim-image" style={appearanceStyle(appearance)}>
      <div className="prim-inner container" style={{ textAlign: align }}>
        {src ? (
          <figure style={{ margin: 0, display: "inline-block", maxWidth: "100%" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} style={imgStyle} loading="lazy" />
            {caption && (
              <figcaption className="prim-image-caption">{caption}</figcaption>
            )}
          </figure>
        ) : (
          <div className="prim-image-placeholder">
            No image — upload one in the side panel
          </div>
        )}
      </div>
    </div>
  );
}
