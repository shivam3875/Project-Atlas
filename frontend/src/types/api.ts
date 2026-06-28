export interface RouteController {
  name: string;
  filePath: string;
  hasDoc: boolean;
}

export interface ApiRoute {
  method: string;
  path: string;
  handlerName: string;
  controller: RouteController;
  services: string[];
  repositories: string[];
  dependencies: string[];
  hasDoc: boolean;
}

export interface ApiExplorerData {
  total: number;
  groups: Record<string, ApiRoute[]>;
  routes: ApiRoute[];
}