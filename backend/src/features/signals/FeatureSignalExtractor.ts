import type { ProjectKnowledge } from "../../Knowledge/models/ProjectKnowledge";
import type { FeatureSignal, SignalReason } from "../models/FeatureSignal";

const FEATURE_KEYWORD_MAP: Record<string, string> = {
  auth: "authentication", authentication: "authentication", login: "authentication",
  register: "authentication", signup: "authentication", jwt: "authentication",
  user: "users", users: "users", profile: "users", account: "users",
  payment: "payment", payments: "payment", checkout: "payment", billing: "payment",
  stripe: "payment", invoice: "payment",
  order: "orders", orders: "orders", cart: "orders",
  notification: "notifications", notifications: "notifications",
  email: "notifications", mail: "notifications", sms: "notifications",
  product: "products", products: "products", catalog: "products", inventory: "products",
  admin: "administration", dashboard: "administration",
  search: "search",
  chat: "messaging", message: "messaging", messages: "messaging",
  upload: "filemanagement", file: "filemanagement", files: "filemanagement",
};

const normalize = (s: string): string => s.toLowerCase().replace(/[._-]/g, "");

const matchKeyword = (text: string): string | null => {
  const normalized = normalize(text);
  for (const [keyword, feature] of Object.entries(FEATURE_KEYWORD_MAP)) {
    if (normalized.includes(keyword)) return feature;
  }
  return null;
};

// Signal weights — route paths are the strongest signal (explicit user-facing
// intent), naming conventions are progressively weaker as you move away from
// the API boundary
const WEIGHTS: Record<SignalReason, number> = {
  ROUTE_PREFIX: 15,
  CONTROLLER_NAME: 10,
  SERVICE_NAME: 8,
  REPOSITORY_NAME: 8,
  MIDDLEWARE_NAME: 6,
  COLLECTION_NAME: 8,
  COMPONENT_NAME: 5,
  EXTERNAL_API_NAME: 4,
  DEPENDENCY_REINFORCEMENT: 0,
};

export class FeatureSignalExtractor {
  static extract(knowledge: ProjectKnowledge): FeatureSignal[] {
    const signals: FeatureSignal[] = [];

    const emit = (
      entityId: string,
      text: string,
      reason: SignalReason
    ) => {
      const candidate = matchKeyword(text);
      if (!candidate) return;
      signals.push({
        entityId,
        candidateFeature: candidate,
        weight: WEIGHTS[reason],
        reason,
      });
    };

    // Route prefixes — strongest signal
    for (const route of knowledge.routes) {
      emit(route.id, route.path, "ROUTE_PREFIX");
    }

    // Controller names
    for (const cls of knowledge.classes) {
      if (cls.name.toLowerCase().includes("controller")) {
        emit(cls.id, cls.name, "CONTROLLER_NAME");
      }
    }

    // Service names
    for (const service of knowledge.services) {
      emit(service.id, service.name, "SERVICE_NAME");
    }

    // Repository names
    for (const repo of knowledge.repositories) {
      emit(repo.id, repo.name, "REPOSITORY_NAME");
    }

    // Component names
    for (const component of knowledge.components) {
      emit(component.id, component.name, "COMPONENT_NAME");
    }

    // Middleware names
    for (const mw of knowledge.middleware) {
      emit(mw.id, mw.name, "MIDDLEWARE_NAME");
    }

    // Collection names
    for (const collection of knowledge.collections) {
      emit(collection.id, collection.name, "COLLECTION_NAME");
    }

    // External API names
    for (const api of knowledge.externalApis) {
      emit(api.id, api.name, "EXTERNAL_API_NAME");
    }

    return signals;
  }
}