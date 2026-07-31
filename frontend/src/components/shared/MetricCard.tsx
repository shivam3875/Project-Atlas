interface MetricCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon?: React.ReactNode;
  color?: string;
}

export const MetricCard = ({ label, value, sub, icon, color = "#89b4fa" }: MetricCardProps) => (
  <div className="bg-neutral-900 border border-white/10 rounded-2xl p-4 flex flex-col gap-1">
    <div className="flex items-center justify-between">
      <span className="text-neutral-400 text-xs">{label}</span>
      {icon && <span style={{ color }}>{icon}</span>}
    </div>
    <span className="text-white text-2xl font-semibold">{value}</span>
    {sub && <span className="text-neutral-500 text-xs">{sub}</span>}
  </div>
);