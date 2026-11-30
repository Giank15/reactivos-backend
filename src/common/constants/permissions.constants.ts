/**
 * Vocabulario del sistema de permisos.
 *
 * Las ACCIONES son un conjunto fijo (CRUD).
 * Los MÓDULOS NO se listan aquí: se auto-descubren en tiempo de ejecución
 * escaneando los decoradores @Permissions() de los controladores
 * (ver PermissionDiscoveryService). Para registrar un módulo nuevo basta
 * con decorar un endpoint — no hace falta tocar este archivo.
 */

export const PERMISSION_ACTIONS = ['create', 'read', 'update', 'delete'] as const;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export const ACTION_LABELS: Record<PermissionAction, string> = {
  create: 'Crear',
  read: 'Ver',
  update: 'Editar',
  delete: 'Eliminar',
};

const ACTION_SET = new Set<string>(PERMISSION_ACTIONS);

export function isValidAction(action: string): boolean {
  return ACTION_SET.has(action);
}

export interface ModuleDefinition {
  id: string;
  label: string;
  description: string;
}

/**
 * Etiquetas amigables OPCIONALES para los módulos descubiertos.
 * Es solo cosmético: si un módulo descubierto no aparece aquí, su id se
 * "humaniza" automáticamente. No es la fuente de verdad de qué módulos existen.
 */
export const MODULE_METADATA_MAP: Record<
  string,
  { label: string; description: string }
> = {
  gallery: {
    label: 'Galería',
    description: 'Visualización y gestión de imágenes y videos',
  },
  'gallery-labels': {
    label: 'Etiquetas de galería',
    description: 'Catálogo administrable de etiquetas para la galería',
  },
  buildings: {
    label: 'Instalaciones',
    description: 'Lista de las instalaciones vinculos',
  },
  managers: {
    label: 'Responsables y encargados',
    description: 'Gestión de los perfiles del personal responsable de los laboratorios',
  },
  reagents: {
    label: 'Reactivos',
    description: 'Catálogo administrable de los reactivos disponibles',
  },
  shelves: {
    label: 'Estantes',
    description: 'Lista de los estantes donde se almacenan los reactivos e instrumentos',
  },
  tools: {
    label: 'Instrumentos',
    description: 'Catálogo administrable de los instrumentos disponibles',
  },
  roles: {
    label: 'Roles y Permisos',
    description: 'Creación y configuración de roles de acceso',
  },
  users: {
    label: 'Usuarios',
    description: 'Gestión de cuentas de usuario del sistema',
  },
};

/** Convierte un id de módulo en una etiqueta legible como respaldo. */
export function humanizeModuleId(id: string): string {
  return id
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
