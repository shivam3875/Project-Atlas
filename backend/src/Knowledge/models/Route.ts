export interface RouteEntity {
  id: string; // `${method}:${path}`
  method: string;
  path: string;
  handlerName: string;
  middlewareNames: string[];
  filePath: string;
}