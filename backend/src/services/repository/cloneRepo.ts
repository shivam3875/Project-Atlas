import simpleGit from "simple-git";
import path from "path";
import fs from "fs";

interface CloneResult {
  repoName: string;
  localPath: string;
}

const REPOSITORIES_DIR = path.join(process.cwd(), "repositories");

const extractRepoName = (repoUrl: string): string => {
  const cleaned = repoUrl.trim().replace(/\.git$/, "").replace(/\/+$/, "");
  const segments = cleaned.split("/");
  const name = segments[segments.length - 1];

  if (!name) {
    throw new Error("Invalid repository URL: could not extract repo name");
  }

  return name;
};

const ensureRepositoriesDir = (): void => {
  if (!fs.existsSync(REPOSITORIES_DIR)) {
    fs.mkdirSync(REPOSITORIES_DIR, { recursive: true });
  }
};

export const cloneRepository = async (repoUrl: string): Promise<CloneResult> => {
  if (!repoUrl || !repoUrl.trim()) {
    throw new Error("repoUrl is required");
  }

  const repoName = extractRepoName(repoUrl);
  ensureRepositoriesDir();

  const localPath = path.join(REPOSITORIES_DIR, repoName);

  // Fresh clone every time — remove stale copy if it exists
  if (fs.existsSync(localPath)) {
    fs.rmSync(localPath, { recursive: true, force: true });
  }

  try {
    const git = simpleGit();
    await git.clone(repoUrl, localPath);
  } catch (err) {
    throw new Error(
      `Failed to clone repository "${repoUrl}": ${(err as Error).message}`
    );
  }

  return { repoName, localPath };
};