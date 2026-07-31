const TYPE_COLOR: Record<string, string> = {
  feature: "#cba6f7",
  route: "#89b4fa",
  controller: "#89dceb",
  service: "#a6e3a1",
  repository: "#fab387",
  component: "#f9e2af",
  collection: "#f38ba8",
  externalApi: "#eba0ac",
  middleware: "#b4befe",
};

export const EntityBadge = ({ type }: { type: string }) => (
  <span
    className="text-[10px] font-medium rounded-full px-2 py-0.5 uppercase"
    style={{ background: `${TYPE_COLOR[type] ?? "#6c7086"}22`, color: TYPE_COLOR[type] ?? "#6c7086" }}
  >
    {type}
  </span>
);