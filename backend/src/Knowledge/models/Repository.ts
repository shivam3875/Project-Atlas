// "Repository" here means the data-access layer entity (repository pattern),
// not the git repository. Distinct naming to avoid confusion: RepositoryEntity.
export interface RepositoryEntity {
  id: string;
  name: string;
  filePath: string;
  className?: string;
  methods: string[];
  collectionsUsed: string[]; // cross-reference into CollectionEntity[]
}