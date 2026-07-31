export interface Candidate {
  name: string; // normalized, e.g. "authentication"
  displayName: string; // e.g. "Authentication"
  sources: string[]; // entity ids that suggested this candidate
}