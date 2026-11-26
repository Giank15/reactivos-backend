import { Injectable, OnApplicationBootstrap, Logger, Inject } from '@nestjs/common';
import { DiscoveryService, Reflector } from '@nestjs/core';
import {
  PERMISSIONS_KEY,
  PermissionRequirement,
} from '../decorators/permissions.decorator.js';
import {
  ModuleDefinition,
  MODULE_METADATA_MAP,
  humanizeModuleId,
} from '../constants/permissions.constants.js';

/**
 * Construye el catálogo de módulos de permisos escaneando, al arrancar la
 * app, todos los decoradores @Permissions() de los controladores.
 *
 * Resultado: la lista de módulos NO está hardcodeada. Agregar
 * `@Permissions({ resource: 'x', action: '...' })` en cualquier endpoint
 * hace que 'x' aparezca automáticamente en el catálogo y en la UI.
 */
@Injectable()
export class PermissionDiscoveryService implements OnApplicationBootstrap {
  private readonly logger = new Logger(PermissionDiscoveryService.name);
  private modules: ModuleDefinition[] = [];
  private moduleIds = new Set<string>();

  constructor(
    @Inject(DiscoveryService) private readonly discovery: DiscoveryService,
    @Inject(Reflector) private readonly reflector: Reflector,
  ) { }

  onApplicationBootstrap(): void {
    const resources = new Set<string>();

    for (const wrapper of this.discovery.getControllers()) {
      const instance = wrapper.instance;
      const metatype = wrapper.metatype;
      if (!instance || !metatype) continue;

      // @Permissions() a nivel de clase
      this.collect(this.reflector.get(PERMISSIONS_KEY, metatype), resources);

      // @Permissions() a nivel de método
      const proto = Object.getPrototypeOf(instance);
      for (const methodName of Object.getOwnPropertyNames(proto)) {
        if (methodName === 'constructor') continue;
        const handler = proto[methodName];
        if (typeof handler !== 'function') continue;
        this.collect(this.reflector.get(PERMISSIONS_KEY, handler), resources);
      }
    }

    this.moduleIds = resources;
    this.modules = [...resources].sort().map((id) => ({
      id,
      label: MODULE_METADATA_MAP[id]?.label ?? humanizeModuleId(id),
      description: MODULE_METADATA_MAP[id]?.description ?? '',
    }));

    this.logger.log(
      `Catálogo de permisos auto-descubierto (${this.modules.length}): ` +
      `${this.modules.map((m) => m.id).join(', ') || '(ninguno)'}`,
    );
  }

  private collect(
    perms: PermissionRequirement[] | undefined,
    into: Set<string>,
  ): void {
    if (!Array.isArray(perms)) return;
    for (const p of perms) {
      if (p?.resource) into.add(p.resource);
    }
  }

  /** Catálogo de módulos descubiertos, ordenado alfabéticamente. */
  getModules(): ModuleDefinition[] {
    return this.modules;
  }

  /** ¿Existe un endpoint protegido para este módulo? */
  isValidModule(id: string): boolean {
    return this.moduleIds.has(id);
  }
}
