import { useState, useEffect, useRef } from "react";
import { getGenerationProgress } from "../services/projectApi";

export interface ProgressPhase {
  completed: number;
  total: number;
  failed: number;
}

export interface GenerationProgressData {
  jobId: string;
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  totalItems: number;
  processedItems: number;
  failedItems: number;
  progress: {
    functions: ProgressPhase;
    files: ProgressPhase;
    subsystems: ProgressPhase;
    modules: ProgressPhase;
    repository: ProgressPhase;
  };
  startedAt: string | null;
  completedAt: string | null;
  error?: string;
}

export const useGenerationProgress = (
  projectId: string,
  pollIntervalMs = 3000
) => {
  const [data, setData] = useState<GenerationProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetch = async () => {
    try {
      const result = await getGenerationProgress(projectId);
      setData(result);
      setError(null);

      // Stop polling once terminal state reached
      if (result.status === "COMPLETED" || result.status === "FAILED") {
        stopPolling();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const startPolling = () => {
    fetch();
    intervalRef.current = setInterval(fetch, pollIntervalMs);
  };

  const stopPolling = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    startPolling();
    return () => stopPolling();
  }, [projectId]);

  return { data, loading, error, refetch: fetch };
};