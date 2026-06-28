import { useParams } from "react-router-dom";

export const useProjectId = (): string => {
  const { projectId } = useParams<{ projectId: string }>();
  if (!projectId) throw new Error("No projectId in URL");
  return projectId;
};