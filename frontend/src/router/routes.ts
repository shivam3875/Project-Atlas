import type { NavItem } from "../types/navigation";

export const NAV_ITEMS: NavItem[] = [
  {
    path: "/",
    label: "Dashboard",
    emoji: "📊",
    description: "Project overview",
  },
  {
    path: "/docs",
    label: "Documentation",
    emoji: "📚",
    description: "Browse generated docs",
  },
  {
    path: "/architecture",
    label: "Architecture",
    emoji: "🗺️",
    description: "Dependency graph",
  },
  {
    path: "/api",
    label: "Routes",
    emoji: "🛣️",
    description: "Routes & endpoints",
  },
  {
    path: "/components",
    label: "Components",
    emoji: "🧩",
    description: "React components",
  },
  {
    path: "/generation",
    label: "Generation",
    emoji: "⚡",
    description: "Doc pipeline",
  },
  {
    path: "/coverage",
    label: "Coverage",
    emoji: "📈",
    description: "Doc coverage",
  },
];