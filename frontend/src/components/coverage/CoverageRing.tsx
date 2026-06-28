interface CoverageRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  label: string;
}

const CoverageRing = ({
  percentage,
  size = 120,
  strokeWidth = 10,
  color,
  label,
}: CoverageRingProps) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = ((100 - percentage) / 100) * circumference;

  const gradeColor =
    percentage >= 90
      ? "#46ab31"
      : percentage >= 70
      ? "#fab387"
      : "#f38ba8";

  const grade =
    percentage >= 90 ? "A" : percentage >= 80 ? "B" : percentage >= 70 ? "C" : "D";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          {/* Background ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#313244"
            strokeWidth={strokeWidth}
          />
          {/* Progress ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={filled}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 0.8s ease" }}
          />
        </svg>

        {/* Center text */}
        <div style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}>
          <div style={{
            fontSize: 22,
            fontWeight: 700,
            color: gradeColor,
            lineHeight: 1,
          }}>
            {percentage}%
          </div>
        </div>
      </div>

      <div style={{
        color: "#fff",
        fontSize: 13,
        marginTop: 10,
      }}>
        {label}
      </div>
    </div>
  );
};

export default CoverageRing;