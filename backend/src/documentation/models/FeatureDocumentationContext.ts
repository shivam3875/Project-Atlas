export interface FeatureDocumentationContext {
  feature: string; // display name
  featureId: string;
  confidence: number;

  routes: { method: string; path: string; handlerName: string }[];
  controllers: { name: string; methods: string[] }[];
  services: { name: string; methods: string[] }[];
  repositories: { name: string; methods: string[]; collectionsUsed: string[] }[];
  collections: { name: string; fields: { name: string; type: string }[] }[];
  middleware: { name: string }[];
  components: { name: string; props: string[]; hooksUsed: string[] }[];
  externalApis: { name: string; category: string }[];

  dependencies: {
    featureId: string;
    featureName: string;
    relation: string;
    confidence: number;
  }[];

  dependents: {
    featureId: string;
    featureName: string;
    relation: string;
  }[]; // features that depend ON this one — reverse direction
}