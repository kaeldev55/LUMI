
export interface DependencyNode {
  id: string;
  dependencies?: string[];
}

export type DependencyErrorCode =
  | "duplicate-module"
  | "invalid-module-id"
  | "invalid-dependencies"
  | "missing-dependency"
  | "circular-dependency";

export class DependencyResolutionError extends Error {
  constructor(
    public readonly code: DependencyErrorCode,
    message: string,
    public readonly moduleId?: string,
    public readonly dependencyId?: string
  ) {
    super(message);
    this.name = "DependencyResolutionError";
  }
}

export class ModuleDependencyResolver {
  resolve<T extends DependencyNode>(
    modules: readonly T[]
  ): T[] {
    const moduleMap = new Map<string, T>();
    const registrationOrder = new Map<string, number>();

    modules.forEach((module, index) => {
      if (
        typeof module.id !== "string" ||
        !/^[a-z0-9_-]{2,40}$/.test(module.id)
      ) {
        throw new DependencyResolutionError(
          "invalid-module-id",
          `Invalid module ID: ${String(module.id)}`,
          String(module.id)
        );
      }

      if (moduleMap.has(module.id)) {
        throw new DependencyResolutionError(
          "duplicate-module",
          `Duplicate module ID: ${module.id}`,
          module.id
        );
      }

      if (
        module.dependencies !== undefined &&
        (
          !Array.isArray(module.dependencies) ||
          module.dependencies.some(
            dependency => typeof dependency !== "string"
          )
        )
      ) {
        throw new DependencyResolutionError(
          "invalid-dependencies",
          `Invalid dependency list for module: ${module.id}`,
          module.id
        );
      }

      moduleMap.set(module.id, module);
      registrationOrder.set(module.id, index);
    });

    const dependencyCounts = new Map<string, number>();
    const dependents = new Map<string, string[]>();

    for (const module of modules) {
      const dependencies = module.dependencies ?? [];
      const uniqueDependencies = new Set<string>();

      for (const dependencyId of dependencies) {
        if (uniqueDependencies.has(dependencyId)) {
          throw new DependencyResolutionError(
            "invalid-dependencies",
            `Duplicate dependency "${dependencyId}" in module "${module.id}"`,
            module.id,
            dependencyId
          );
        }

        uniqueDependencies.add(dependencyId);

        if (dependencyId === module.id) {
          throw new DependencyResolutionError(
            "circular-dependency",
            `Module "${module.id}" cannot depend on itself.`,
            module.id,
            dependencyId
          );
        }

        if (!moduleMap.has(dependencyId)) {
          throw new DependencyResolutionError(
            "missing-dependency",
            `Module "${module.id}" requires missing module "${dependencyId}".`,
            module.id,
            dependencyId
          );
        }

        const currentDependents =
          dependents.get(dependencyId) ?? [];

        currentDependents.push(module.id);
        dependents.set(dependencyId, currentDependents);
      }

      dependencyCounts.set(
        module.id,
        uniqueDependencies.size
      );
    }

    const ready: string[] = [];

    for (const module of modules) {
      if (dependencyCounts.get(module.id) === 0) {
        ready.push(module.id);
      }
    }

    const orderedIds: string[] = [];

    while (ready.length > 0) {
      ready.sort(
        (a, b) =>
          registrationOrder.get(a)! -
          registrationOrder.get(b)!
      );

      const currentId = ready.shift()!;
      orderedIds.push(currentId);

      for (const dependentId of dependents.get(currentId) ?? []) {
        const remaining =
          dependencyCounts.get(dependentId)! - 1;

        dependencyCounts.set(dependentId, remaining);

        if (remaining === 0) {
          ready.push(dependentId);
        }
      }
    }

    if (orderedIds.length !== modules.length) {
      const unresolved = modules
        .filter(module => !orderedIds.includes(module.id))
        .map(module => module.id);

      throw new DependencyResolutionError(
        "circular-dependency",
        `Circular dependency detected among modules: ${unresolved.join(", ")}`
      );
    }

    return orderedIds.map(id => moduleMap.get(id)!);
  }
}
