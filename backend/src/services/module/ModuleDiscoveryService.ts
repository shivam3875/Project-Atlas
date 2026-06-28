
import { SubsystemRepository } from "../../repositories/SubsystemRepository";

export class ModuleDiscoveryService {
  private projectId: string;

  constructor(projectId: string) {
    this.projectId = projectId;
  }

  async discoverFromSubsystems(): Promise<Map<string, string[]>> {
    const subsystems = await SubsystemRepository.findByProject(this.projectId);
    const moduleMap = new Map<string, string[]>();

    for (const subsystem of subsystems) {
      // Because we fixed the parser, parentFolder is now guaranteed to be the accurate Module name.
      // e.g., subsystem "auth/controllers" -> parentFolder is "auth"
      // e.g., subsystem "controllers" -> parentFolder is "core"
      const moduleName = subsystem.parentFolder || "core";

      if (!moduleMap.has(moduleName)) {
        moduleMap.set(moduleName, []);
      }
      
      moduleMap.get(moduleName)!.push(subsystem.name);
    }

    return moduleMap;
  }

  getDisplayName(moduleName: string): string {
    const map: Record<string, string> = {
      core: "Core System",
      auth: "Authentication",
      user: "User Management",
      users: "User Management",
      shared: "Shared Resources",
      common: "Common Utilities",
    };

    return (
      map[moduleName.toLowerCase()] ??
      moduleName.charAt(0).toUpperCase() + moduleName.slice(1)
    );
  }
}