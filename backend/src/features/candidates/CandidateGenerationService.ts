import type { ProjectKnowledge } from "../../Knowledge/models/ProjectKnowledge";
import type { Candidate } from "../models/Candidate";

// Known keyword → canonical feature name mappings
// (same idea as the subsystem display-name map, reused here at the feature level)
const FEATURE_KEYWORD_MAP: Record<string, string> = {
  auth: "Authentication", authentication: "Authentication", login: "Authentication",
  register: "Authentication", signup: "Authentication", jwt: "Authentication",
  user: "Users", users: "Users", profile: "Users", account: "Users",
  payment: "Payment", payments: "Payment", checkout: "Payment", billing: "Payment",
  stripe: "Payment", invoice: "Payment",
  order: "Orders", orders: "Orders", cart: "Orders",
  notification: "Notifications", notifications: "Notifications",
  email: "Notifications", mail: "Notifications", sms: "Notifications",
  product: "Products", products: "Products", catalog: "Products", inventory: "Products",
  admin: "Administration", dashboard: "Administration",
  search: "Search",
  chat: "Messaging", message: "Messaging", messages: "Messaging",
  upload: "File Management", file: "File Management", files: "File Management",
};

const normalize = (s: string): string =>
  s.toLowerCase().replace(/[._-]/g, "").trim();

const extractKeywordFromName = (name: string): string | null => {
  const normalized = normalize(name);
  for (const [keyword, feature] of Object.entries(FEATURE_KEYWORD_MAP)) {
    if (normalized.includes(keyword)) return feature;
  }
  return null;
};

const extractKeywordFromRoutePath = (path: string): string | null => {
  // /api/auth/login → "auth" → Authentication
  const segments = path.toLowerCase().split("/").filter(Boolean);
  for (const segment of segments) {
    if (segment === "api" || segment === "v1" || segment === "v2") continue;
    const cleaned = segment.replace(/:\w+/g, ""); // strip :id params
    if (FEATURE_KEYWORD_MAP[cleaned]) return FEATURE_KEYWORD_MAP[cleaned];
  }
  return null;
};

export class CandidateGenerationService {
  static generate(knowledge: ProjectKnowledge): Candidate[] {
    const candidateMap = new Map<string, Candidate>();

    const addSource = (displayName: string, entityId: string) => {
      const key = normalize(displayName);
      if (!candidateMap.has(key)) {
        candidateMap.set(key, { name: key, displayName, sources: [] });
      }
      candidateMap.get(key)!.sources.push(entityId);
    };

    // Source 1: route prefixes
    for (const route of knowledge.routes) {
      const feature = extractKeywordFromRoutePath(route.path);
      if (feature) addSource(feature, route.id);
    }

    // Source 2: controller names (classes classified as controllers via fileType,
    // approximated here via class name suffix since "controller" classification
    // lives on FileEntity, not ClassEntity directly)
    for (const cls of knowledge.classes) {
      if (cls.name.toLowerCase().includes("controller")) {
        const feature = extractKeywordFromName(cls.name);
        if (feature) addSource(feature, cls.id);
      }
    }

    // Source 3: service names
    for (const service of knowledge.services) {
      const feature = extractKeywordFromName(service.name);
      if (feature) addSource(feature, service.id);
    }

    // Source 4: repository names
    for (const repo of knowledge.repositories) {
      const feature = extractKeywordFromName(repo.name);
      if (feature) addSource(feature, repo.id);
    }

    // Source 5: React pages/components
    for (const component of knowledge.components) {
      const feature = extractKeywordFromName(component.name);
      if (feature) addSource(feature, component.id);
    }

    return Array.from(candidateMap.values());
  }
}