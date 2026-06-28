import { useState, useEffect } from "react";
import { getApiExplorer } from "../services/projectApi";
import type { ApiExplorerData, ApiRoute } from "../types/api";

export const useApiExplorer = (projectId: string) => {
  const [data, setData] = useState<ApiExplorerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<ApiRoute | null>(null);

  useEffect(() => {
    if (!projectId) return;
    fetchData();
  }, [projectId]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getApiExplorer(projectId);
      setData(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, error, selectedRoute, setSelectedRoute };
};