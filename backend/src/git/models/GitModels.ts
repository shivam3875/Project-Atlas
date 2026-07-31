export interface GitCommit {
  sha: string;
  message: string;
  author: string;
  timestamp: Date;
}

export interface GitChangedFile {
  path: string;
  status: "added" | "modified" | "removed" | "renamed";
  previousPath?: string; // for renames
}

export interface GitPushEvent {
  repositoryUrl: string;
  branch: string;
  commitSha: string;
  previousSha: string;
  commits: GitCommit[];
  changedFiles: GitChangedFile[];
}

export interface GitPullRequestEvent {
  repositoryUrl: string;
  prNumber: number;
  title: string;
  description: string;
  sourceBranch: string;
  targetBranch: string;
  changedFiles: GitChangedFile[];
  commits: GitCommit[];
  action: "opened" | "updated" | "closed" | "merged";
}

export interface GitFileContent {
  path: string;
  content: string;
  sha: string;
}



export interface IncrementalAnalysisJob {
  projectId: string;
  repoUrl: string;
  changedFiles: ChangedFiles;
  commitSha: string;
  branch: string;
}

export interface ChangedFiles {
  added: string[];
  modified: string[];
  removed: string[];
}