import fg from "fast-glob";
import path from "path";
import fs from "fs";

export interface ScannedFile {
  path: string;
  extension: string;
  size: number;
}

const IGNORE_PATTERNS = [
  "**/node_modules/**",
  "**/.git/**",
  "**/dist/**",
  "**/build/**",
];

export const scanRepository = async (repoPath: string): Promise<ScannedFile[]> => {
  if (!repoPath || !fs.existsSync(repoPath)) {
    throw new Error(`Repository path does not exist: ${repoPath}`);
  }

  try {
    const entries = await fg("**/*", {
      cwd: repoPath,
      ignore: IGNORE_PATTERNS,
      onlyFiles: true,
      dot: false,
    });

    const files: ScannedFile[] = entries.map((relativePath) => {
      const fullPath = path.join(repoPath, relativePath);
      const stats = fs.statSync(fullPath);

      return {
        path: relativePath,
        extension: path.extname(relativePath).replace(".", ""),
        size: stats.size,
      };
    });

    return files;
  } catch (err) {
    throw new Error(`Failed to scan repository: ${(err as Error).message}`);
  }
};