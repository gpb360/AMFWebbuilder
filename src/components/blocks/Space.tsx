export type SpaceProps = {
  height: number;
};

export function Space({ height }: SpaceProps) {
  return (
    <div
      className="prim prim-space"
      aria-hidden="true"
      style={{ height: `${height ?? 32}px` }}
    />
  );
}
