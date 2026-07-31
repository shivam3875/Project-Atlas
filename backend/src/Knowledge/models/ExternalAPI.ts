// Represents a call to an external service (Stripe, SendGrid, Redis, etc.)
// detected via import module names that aren't part of the analyzed repo
export interface ExternalApiEntity {
  id: string; // module name, e.g. "stripe"
  name: string;
  usedByFiles: string[];
  category: "payment" | "email" | "cache" | "storage" | "auth" | "unknown";
}