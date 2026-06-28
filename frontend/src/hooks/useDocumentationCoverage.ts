import { useState, useEffect } from "react";
import { getProjectDashboard } from "../services/projectApi";
import type { ProjectDashboard } from "../services/projectApi";

export const useDocumentationCoverage = (projectId: string) => {
  const [data, setData] = useState<ProjectDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    fetch();
  }, [projectId]);

  const fetch = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getProjectDashboard(projectId);
      setData(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, error, refetch: fetch };
};