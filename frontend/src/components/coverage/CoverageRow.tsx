import type { LucideIcon } from "lucide-react";

interface CoverageRowProps {
  label: string;
  // emoji: string;
  emoji:LucideIcon;
  documented: number;
  total: number;
  color: string;
}

const CoverageRow = ({
  label,
  emoji:Icon,
  documented,
  total,
  color,
}: CoverageRowProps) => {
  const percentage = total > 0 ? Math.round((documented / total) * 100) : 0;
  const missing = total - documented;

  const gradeColor =
    percentage >= 90
      ? "#46ab31"
      : percentage >= 70
      ? "#fab387"
      : "#f38ba8";

  return (
    <div style={{
      background: "#0a0a0a",
      border: "1px solid #313244",
      borderRadius: 8,
      padding: "16px 20px",
      marginBottom: 10,
    }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 10,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 16 }}><Icon className="w-5 h-5" /></span>
          <span style={{ color: "#fff", fontSize: 14 }}>{label}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ color: "#6c7086", fontSize: 12 }}>
            {documented}/{total}
          </span>
          <span style={{
            color: gradeColor,
            fontSize: 16,
            fontWeight: 700,
            minWidth: 44,
            textAlign: "right",
          }}>
            {percentage}%
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{
        background: "#313244",
        borderRadius: 4,
        height: 6,
        overflow: "hidden",
      }}>
        <div style={{
          width: `${percentage}%`,
          height: "100%",
          background: gradeColor,
          borderRadius: 4,
          transition: "width 0.6s ease",
        }} />
      </div>

      {/* Stats row */}
      <div style={{
        display: "flex",
        gap: 20,
        marginTop: 10,
      }}>
        <Stat label="Total" value={total} color="#cdd6f4" />
        <Stat label="Documented" value={documented} color="#a6e3a1" />
        <Stat
          label="Missing"
          value={missing}
          color={missing > 0 ? "#f38ba8" : "#6c7086"}
        />
      </div>
    </div>
  );
};

const Stat = ({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) => (
  <div>
    <div style={{ color: "#6c7086", fontSize: 10 }}>{label}</div>
    <div style={{ color, fontSize: 15, fontWeight: 700 }}>{value}</div>
  </div>
);

export default CoverageRow;