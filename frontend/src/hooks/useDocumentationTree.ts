import { useState, useEffect } from "react";
import { getDocumentationTree } from "../services/projectApi";
import type { DocTree } from "../types/docs";

export const useDocumentationTree = (projectId: string) => {
  const [tree, setTree] = useState<DocTree | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    fetchTree();
  }, [projectId]);

  const fetchTree = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getDocumentationTree(projectId);
      setTree(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return { tree, loading, error, refetch: fetchTree };
};