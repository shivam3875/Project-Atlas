import fs from "fs";
import Project from "../../models/Project";

export const deleteLocalClone = async (projectId: string): Promise<void> => {
  const project = await Project.findById(projectId);

  if (!project?.localPath) {
    console.log(`[Cleanup] No localPath found for project: ${projectId}`);
    return;
  }

  const localPath = project.localPath;

  try {
    fs.rmSync(localPath, { recursive: true, force: true });
    project.localPath = undefined;
    await project.save();
    console.log(`[Cleanup] ✓ Deleted local clone: ${localPath}`);
  } catch (err) {
    console.warn(
      `[Cleanup] Could not delete clone: ${(err as Error).message}`
    );
  }
};