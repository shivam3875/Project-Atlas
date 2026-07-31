export interface MiddlewareEntity {
  id: string; // `${filePath}::${functionName}`
  name: string;
  filePath: string;
  usedByRoutes: string[]; // RouteEntity ids
}