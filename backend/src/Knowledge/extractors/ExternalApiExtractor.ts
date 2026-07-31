    import type { ExternalApiEntity } from "../models/ExternalAPI";
import type { IFileAnalysis } from "../../models/FileAnalysis";

const KNOWN_EXTERNAL_APIS: Record<
  string,
  ExternalApiEntity["category"]
> = {
  stripe: "payment",
  paypal: "payment",
  sendgrid: "email",
  nodemailer: "email",
  twilio: "email",
  redis: "cache",
  ioredis: "cache",
  "aws-sdk": "storage" as any, // string literal key fix below
  cloudinary: "storage",
  multer: "storage",
  jsonwebtoken: "auth",
  passport: "auth",
  bcrypt: "auth",
};

export class ExternalApiExtractor {
  static extract(analyses: IFileAnalysis[]): ExternalApiEntity[] {
    const moduleUsage = new Map<string, Set<string>>();

    for (const analysis of analyses) {
      for (const imp of analysis.imports) {
        const moduleName = imp.module;
        const known = Object.keys(KNOWN_EXTERNAL_APIS).find(
          (key) => moduleName === key || moduleName.startsWith(`${key}/`)
        );

        if (!known) continue;

        if (!moduleUsage.has(known)) moduleUsage.set(known, new Set());
        moduleUsage.get(known)!.add(analysis.filePath);
      }
    }

    const entities: ExternalApiEntity[] = [];
    for (const [name, files] of moduleUsage.entries()) {
      entities.push({
        id: name,
        name,
        usedByFiles: Array.from(files),
        category: KNOWN_EXTERNAL_APIS[name] ?? "unknown",
      });
    }

    return entities;
  }
}