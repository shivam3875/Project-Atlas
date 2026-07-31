export interface FileEntity {
  id: string; // filePath itself, used as the canonical identifier
  path: string;
  extension: string;
  size: number;
  fileType: string; // controller | service | repository | route | component | page | hook | unknown
}