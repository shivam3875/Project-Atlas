import type { FileEntity } from "./File";
import type { ClassEntity } from "./Class";
import type { FunctionEntity } from "./Function";
import type { RouteEntity } from "./Route";
import type { ComponentEntity } from "./Component";
import type { ServiceEntity } from "./Service";
import type { RepositoryEntity } from "./Repository";
import type { MiddlewareEntity } from "./Middleware";
import type { CollectionEntity } from "./Collection";
import type { ExternalApiEntity } from "./ExternalAPI";
import type { Relationship } from "./Relationship";

export interface ProjectKnowledge {
  projectId: string;
  generatedAt: Date;

  files: FileEntity[];
  classes: ClassEntity[];
  functions: FunctionEntity[];
  routes: RouteEntity[];
  components: ComponentEntity[];
  services: ServiceEntity[];
  repositories: RepositoryEntity[];
  middleware: MiddlewareEntity[];
  collections: CollectionEntity[];
  externalApis: ExternalApiEntity[];
  relationships: Relationship[];

}