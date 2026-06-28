import type { ReactComponent } from "@/types/component";
import type { LucideIcon } from "lucide-react";

interface ProgressBarProps {
  label: string;
  completed: number;
  total: number;
  failed: number;
  color: string;
  emoji:LucideIcon
}

const ProgressBar = ({
  label,
  completed,
  total,
  failed,
  color,
  emoji: Icon,
}: ProgressBarProps) => {
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  const isComplete = total > 0 && completed >= total;
  const isPending = total === 0;

  return (
    <div style={{ marginBottom: 28 }}>
      {/* Label row */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 8,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 16 }}><Icon className="h-4 w-4" /></span>
          <span style={{ color: "#6c7086", fontSize: 14 }}>{label}</span>
          {isComplete && (
            <span style={{ color: "#a6e3a1", fontSize: 12 }}>✓</span>
          )}
          {failed > 0 && (
            <span style={{
              background: "#3a1c1c",
              border: "1px solid #f38ba8",
              color: "#f38ba8",
              fontSize: 10,
              padding: "1px 6px",
              borderRadius: 10,
            }}>
              {failed} failed
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {isPending ? (
            <span style={{ color: "#6c7086", fontSize: 12 }}>Pending</span>
          ) : (
            <>
              <span style={{ color: "#6c7086", fontSize: 12 }}>
                {completed}/{total}
              </span>
              <span style={{
                color: isComplete ? "#a6e3a1" : color,
                fontSize: 14,
                fontWeight: 700,
                minWidth: 36,
                textAlign: "right",
              }}>
                {percentage}%
              </span>
            </>
          )}
        </div>
      </div>

      {/* Bar */}
      <div style={{
        background: "#313244",
        borderRadius: 6,
        height: 10,
        overflow: "hidden",
        position: "relative",
      }}>
        {/* Completed portion */}
        <div style={{
          position: "absolute",
          left: 0,
          top: 0,
          height: "100%",
          width: `${percentage}%`,
          background: isComplete ? "#46ab31" : color,
          borderRadius: 6,
          transition: "width 0.5s ease",
        }} />

        {/* Failed portion */}
        {failed > 0 && total > 0 && (
          <div style={{
            position: "absolute",
            left: `${percentage}%`,
            top: 0,
            height: "100%",
            width: `${Math.round((failed / total) * 100)}%`,
            background: "#f38ba8",
            opacity: 0.5,
          }} />
        )}

        {/* Animated shimmer when running */}
        {!isComplete && !isPending && percentage > 0 && (
          <div style={{
            position: "absolute",
            top: 0,
            left: `${Math.max(0, percentage - 10)}%`,
            width: "10%",
            height: "100%",
            background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)",
            animation: "shimmer 1.5s infinite",
          }} />
        )}
      </div>
    </div>
  );
};

export default ProgressBar;