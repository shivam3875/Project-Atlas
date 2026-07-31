// Maps a normalized base term to its synonym/related-term cluster.
// Bidirectional in effect — if any term in a cluster matches, all terms
// in that cluster become searchable keywords for the entity.
const SYNONYM_CLUSTERS: string[][] = [
  ["auth", "authentication", "login", "signin", "signup", "register", "jwt", "token"],
  ["user", "users", "profile", "account", "member"],
  ["payment", "payments", "checkout", "billing", "stripe", "invoice", "charge"],
  ["order", "orders", "cart", "purchase", "checkout"],
  ["notification", "notifications", "email", "mail", "sms", "alert"],
  ["product", "products", "catalog", "inventory", "item"],
  ["admin", "administration", "dashboard"],
  ["search", "find", "query", "filter"],
  ["chat", "message", "messages", "messaging"],
  ["file", "files", "upload", "storage", "attachment"],
  ["redis", "cache", "caching"],
  ["delete", "remove", "destroy"],
  ["create", "add", "new", "insert"],
  ["update", "edit", "modify", "patch"],
  ["get", "fetch", "retrieve", "find", "list"],
];

export class KeywordExpander {
  static expand(name: string): string[] {
    const keywords = new Set<string>();

    // 1. The raw name itself
    keywords.add(name.toLowerCase());

    // 2. Split camelCase / PascalCase into individual words
    //    e.g. "AuthService" -> ["auth", "service"]
    const words = this.splitWords(name);
    words.forEach((w) => keywords.add(w));

    // 3. Strip common suffixes to get the "core" term
    //    e.g. "authservice" -> "auth", "userrepository" -> "user"
    const stripped = name
      .toLowerCase()
      .replace(/(service|controller|repository|component|middleware|page)$/, "");
    if (stripped && stripped !== name.toLowerCase()) {
      keywords.add(stripped);
    }

    // 4. Expand via synonym clusters — if any word matches a cluster member,
    //    add every term in that cluster
    for (const word of [...keywords]) {
      for (const cluster of SYNONYM_CLUSTERS) {
        if (cluster.includes(word)) {
          cluster.forEach((term) => keywords.add(term));
        }
      }
    }

    return Array.from(keywords);
  }

  // Splits "AuthController" -> ["auth", "controller"], "getUserById" -> ["get", "user", "by", "id"]
  private static splitWords(name: string): string[] {
    return name
      .replace(/([a-z])([A-Z])/g, "$1 $2") // camelCase boundary
      .replace(/[._-]/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.toLowerCase());
  }
}