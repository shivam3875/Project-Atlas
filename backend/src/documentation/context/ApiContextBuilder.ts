import { KnowledgeRepository } from "../../Knowledge/KnowledgeRepository";
import { FeatureGraphRepository } from "../../models/FeatureGraphRepository";

export interface ApiMechanicalContext {
  method: string;
  path: string;
  controller: string | null;
  handlerName: string;
  middleware: string[];
  requestType: string;
  responseType: string;
  featureId: string | null;
  featureName: string | null;
}

export class ApiContextBuilder {
  // Builds the FULLY mechanical part — no AI, every field is derived from AST facts
  static async buildMechanical(
    projectId: string,
    routeId: string
  ): Promise<ApiMechanicalContext | null> {
    const knowledge = await KnowledgeRepository.loadKnowledge(projectId);
    if (!knowledge) return null;

    const route = knowledge.routes.find((r) => r.id === routeId);
    if (!route) return null;

    // Find the controller class whose file matches the route's file
    const controller = knowledge.classes.find(
      (c) =>
        c.filePath === route.filePath &&
        c.name.toLowerCase().includes("controller")
    );

    // Find middleware applied via USES_MIDDLEWARE relationship
    const middlewareRelations = knowledge.relationships.filter(
      (r) => r.sourceId === route.id && r.relationshipType === "USES_MIDDLEWARE"
    );
    const middleware = middlewareRelations
      .map((rel) => knowledge.middleware.find((m) => m.id === rel.targetId)?.name)
      .filter((name): name is string => !!name);

    // Best-effort request/response type inference from handler function signature
    const handlerFn = knowledge.functions.find(
      (fn) => fn.filePath === route.filePath && fn.name === route.handlerName
    );
    const requestType = handlerFn
      ? handlerFn.parameters.join(", ") || "none"
      : "unknown";
    const responseType = handlerFn?.returnType ?? "unknown";

    // Resolve which feature this route belongs to
    const features = await FeatureGraphRepository.listFeatures(projectId);
    const parentFeature = features.find((f) => f.routes.includes(route.id));

    return {
      method: route.method,
      path: route.path,
      controller: controller?.name ?? null,
      handlerName: route.handlerName,
      middleware,
      requestType,
      responseType,
      featureId: parentFeature?.featureId ?? null,
      featureName: parentFeature?.name ?? null,
    };
  }
}