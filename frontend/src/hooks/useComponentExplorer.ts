import { useState, useEffect, useMemo } from "react";
import { getComponentExplorer } from "../services/projectApi";
import type { ComponentExplorerData, ReactComponent } from "../types/component";

export const useComponentExplorer = (projectId: string) => {
  const [data, setData] = useState<ComponentExplorerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedComponent, setSelectedComponent] =
    useState<ReactComponent | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("All");

  useEffect(() => {
    if (!projectId) return;
    fetchData();
  }, [projectId]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getComponentExplorer(projectId);
      setData(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const filteredGroups = useMemo(() => {
    if (!data) return {};
    const result: Record<string, ReactComponent[]> = {};

    for (const [group, components] of Object.entries(data.groups)) {
      if (typeFilter !== "All" && group !== typeFilter) continue;

      const filtered = components.filter(
        (c) =>
          !searchQuery ||
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.fileName.toLowerCase().includes(searchQuery.toLowerCase())
      );

      if (filtered.length > 0) result[group] = filtered;
    }

    return result;
  }, [data, searchQuery, typeFilter]);

  const availableTypes = useMemo(
    () => (data ? ["All", ...Object.keys(data.groups)] : ["All"]),
    [data]
  );

  return {
    data,
    loading,
    error,
    selectedComponent,
    setSelectedComponent,
    searchQuery,
    setSearchQuery,
    typeFilter,
    setTypeFilter,
    filteredGroups,
    availableTypes,
  };
};