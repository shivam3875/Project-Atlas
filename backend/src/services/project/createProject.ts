import { Types } from "mongoose";
import Project from "../../models/Project";
import FileModel from "../../models/File";
import { cloneRepository } from "../repository/cloneRepo";
import { scanRepository } from "../repository/fileScanner";

interface CreateProjectResult {
  projectId: Types.ObjectId;
  fileCount: number;
}

export const createProject = async (repoUrl: string): Promise<CreateProjectResult> => {
  if (!repoUrl || !repoUrl.trim()) {
    throw new Error("repoUrl is required");
  }

  const name = repoUrl.split("/").pop()?.replace(".git", "") || "untitled";
  const project = await Project.create({ name, repoUrl, status: "pending" });

  try {
    project.status = "cloning";
    await project.save();
    const { localPath } = await cloneRepository(repoUrl);
    project.localPath = localPath;

    project.status = "scanning";
    await project.save();
    const scannedFiles = await scanRepository(localPath);

    await FileModel.deleteMany({ projectId: project._id });
    const fileDocs = scannedFiles.map((f) => ({
      projectId: project._id,
      path: f.path,
      extension: f.extension,
      size: f.size,
    }));
    await FileModel.insertMany(fileDocs);

    project.status = "ready"; // file scan complete — ready for AST analysis (Step 8)
    await project.save();

    return { projectId: project._id as Types.ObjectId, fileCount: fileDocs.length };
  } catch (err) {
    project.status = "failed";
    await project.save();
    throw err;
  }
};