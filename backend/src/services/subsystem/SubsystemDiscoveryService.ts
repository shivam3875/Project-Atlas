
import { FileAnalysisRepository } from "../../repositories/FileAnalysisRepository";
import { SubsystemRepository } from "../../repositories/SubsystemRepository";
import type { Subsystem } from "../../types/subsystem";

// Extended specifically for MERN Stack (React Frontend + Express/Mongo Backend)
const DISPLAY_NAME_MAP: Record<string, string> = {
  // Backend (Express/Node/Mongo)
  auth: "Authentication",
  users: "User Management",
  models: "Database Models",
  schemas: "Mongoose Schemas",
  controllers: "Controllers",
  services: "Business Logic",
  routes: "API Routes",
  middlewares: "Middlewares",
  config: "Configuration",
  utils: "Utilities",
  
  // Frontend (React)
  components: "React Components",
  pages: "Pages / Views",
  hooks: "Custom Hooks",
  context: "React Context",
  store: "Redux / State Store",
  assets: "Static Assets",
  styles: "Styles",
  
  // Generic Domains
  payment: "Payments",
  product: "Products",
  order: "Orders",
  analytics: "Analytics",
};

const toDisplayName = (name: string): string =>
  DISPLAY_NAME_MAP[name.toLowerCase()] ??
  name.charAt(0).toUpperCase() + name.slice(1);

// Known architectural layers in MERN apps to help distinguish Feature vs Layer patterns
const KNOWN_LAYERS = new Set([
  "controllers", "services", "models", "routes", "middlewares", "repositories",
  "components", "pages", "hooks", "context", "store", "utils", "config"
]);

export class SubsystemDiscoveryService {
  private projectId: string;

  constructor(projectId: string) {
    this.projectId = projectId;
  }

  async discover(): Promise<Subsystem[]> {
    const files = await FileAnalysisRepository.findByProject(this.projectId);
    const subsystemMap = new Map<string, { module: string; files: string[] }>();

    for (const file of files) {
      const info = this.extractArchitectureInfo(file.filePath);
      
      // The unique key for a subsystem is its full path (e.g., 'auth/controllers' or 'controllers')
      const key = info.subsystem; 
      
      if (!subsystemMap.has(key)) {
        subsystemMap.set(key, { module: info.module, files: [] });
      }
      subsystemMap.get(key)!.files.push(file.filePath);
    }

    const subsystems: Subsystem[] = Array.from(subsystemMap.entries()).map(
      ([subsystemPath, data]) => {
        // subsystemPath is either "auth/controllers" or "controllers"
        const folderName = subsystemPath.split("/").pop() ?? subsystemPath;
        
        return {
          name: subsystemPath,
          displayName: toDisplayName(folderName),
          parentFolder: data.module, // We accurately assign the module here
          files: data.files,
        };
      }
    );

    return subsystems;
  }

  async discoverAndSave(): Promise<Subsystem[]> {
    const subsystems = await this.discover();
    await SubsystemRepository.saveAll(this.projectId, subsystems);
    return subsystems;
  }

  private extractArchitectureInfo(filePath: string): { module: string; subsystem: string } {
    // Strip common wrapper directories found in full-stack MERN repos
    const segments = filePath.split("/").filter(s => !["src", "app", "api", "client", "server", "frontend", "backend"].includes(s));

    if (segments.length <= 1) {
      return { module: "core", subsystem: "root" };
    }

    const topFolder = segments[0];
    const subFolder = segments[1];

    if (KNOWN_LAYERS.has(topFolder.toLowerCase())) {
      // Layer-First Pattern (e.g., src/controllers/UserController.ts)
      // The module is generic ("core"), and the subsystem is the layer ("controllers")
      return { module: "core", subsystem: topFolder };
    } 
    
    if (segments.length >= 3 && KNOWN_LAYERS.has(subFolder.toLowerCase())) {
      // Feature-First Pattern (e.g., src/auth/controllers/AuthController.ts)
      // The module is the domain ("auth"), and the subsystem is the specific layer ("auth/controllers")
      return { module: topFolder, subsystem: `${topFolder}/${subFolder}` };
    }

    // Fallback for flat feature folders (e.g., src/auth/AuthHelper.ts)
    return { module: topFolder, subsystem: topFolder };
  }
}