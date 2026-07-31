export interface ApiDocumentation {
  routeId: string; // `${method}:${path}`
  projectId: string;
  featureId?: string;

  // ── Mechanical (zero AI) ──────────────────────────────────────────
  method: string;
  path: string;
  controller: string | null;
  handlerName: string;
  middleware: string[];
  requestType: string; // inferred parameter shape, best-effort
  responseType: string; // inferred return type, best-effort

  // ── AI-generated (one call per endpoint) ────────────────────────────
  purpose: string;
  authenticationRequired: boolean;
  authenticationNotes: string;
  validationNotes: string;
  commonErrors: string[];
  businessRules: string[];

  markdown: string;
  generatedAt: Date;
}