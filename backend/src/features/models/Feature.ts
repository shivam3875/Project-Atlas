export interface Feature {
  id: string; // slug-style, e.g. "authentication"
  name: string; // display name, e.g. "Authentication"
  confidence: number; // 0–1, how certain the engine is this is a real feature

  routes: string[];        // RouteEntity ids
  controllers: string[];   // ClassEntity ids (classified as controllers)
  services: string[];      // ServiceEntity ids
  repositories: string[];  // RepositoryEntity ids
  components: string[];    // ComponentEntity ids
  middleware: string[];    // MiddlewareEntity ids
  collections: string[];   // CollectionEntity ids
  externalApis: string[];  // ExternalApiEntity ids
}