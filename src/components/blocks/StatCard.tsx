import { type Appearance, appearanceStyle } from "@/lib/appearance";
import { resolveIcon } from "@/lib/icon-library";

export type StatCardProps = {
  icon: string;
  metric: string;
  metricSuffix: string;
  label: string;
  description: string;
  align: "left" | "center";
  appearance?: Appearance;
};

export function StatCard({
  icon,
  metric,
  metricSuffix,
  label,
  description,
  align,
  appearance,
}: StatCardProps) {
  const Icon = resolveIcon(icon);

  return (
    <div className="block statcard" style={appearanceStyle(appearance)}>
      <div
        className="statcard-card"
        style={{ textAlign: align }}
        data-align={align}
      >
        {Icon && (
          <div className="statcard-icon">
            <Icon size={28} strokeWidth={1.75} aria-hidden />
          </div>
        )}
        <div className="statcard-metric">
          <strong>{metric}</strong>
          {metricSuffix && <span>{metricSuffix}</span>}
        </div>
        <div className="statcard-label">{label}</div>
        {description && <p className="statcard-description">{description}</p>}
      </div>
    </div>
  );
}
