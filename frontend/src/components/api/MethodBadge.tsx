const METHOD_COLORS: Record<string, { bg: string; color: string }> = {
  GET:    { bg: "#1c3a2e", color: "#a6e3a1" },
  POST:   { bg: "#1c2e3a", color: "#89b4fa" },
  PUT:    { bg: "#3a2e1c", color: "#fab387" },
  PATCH:  { bg: "#2e1c3a", color: "#cba6f7" },
  DELETE: { bg: "#3a1c1c", color: "#f38ba8" },
};

const MethodBadge = ({ method }: { method: string }) => {
  const style = METHOD_COLORS[method] ?? { bg: "#313244", color: "#cdd6f4" };

  return (
    <span className="text-neutral" style={{
      background: style.bg,
      color: style.color,
      border: `1px solid ${style.color}`,
      padding: "2px 8px",
      borderRadius: 4,
      fontSize: 11,
      fontWeight: 700,
      minWidth: 52,
      display: "inline-block",
      textAlign: "center",
    }}>
      {method}
    </span>
  );
};

export default MethodBadge;