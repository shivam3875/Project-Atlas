// A "service" is a derived classification, not a raw AST extraction —
// it's any ClassEntity or FileEntity whose fileType resolves to "service"
export interface ServiceEntity {
  id: string; // same as the underlying ClassEntity/FileEntity id
  name: string;
  filePath: string;
  className?: string;
  methods: string[];
  dependsOn: string[]; // file paths this service imports
  usedBy: string[];    // file paths that import this service
}