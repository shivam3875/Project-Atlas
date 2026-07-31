// Represents a database collection/model (e.g. Mongoose schema)
export interface CollectionEntity {
  id: string; // model name, e.g. "User"
  name: string;
  filePath: string;
  fields: { name: string; type: string }[];
  usedByFiles: string[]; // file paths that import/reference this model
}