import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesService } from '../../modules/roles/roles.service.js';
import {
  PERMISSIONS_KEY,
  PermissionRequirement,
} from '../decorators/permissions.decorator.js';
import { ErrorCodes } from '../constants/error-codes.js';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private reflector: Reflector,
    @Inject(RolesService) private rolesService: RolesService,
  ) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<
      PermissionRequirement[]
    >(PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);

    // Sin @Permissions() => este guard no interviene.
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user || !user.role) {
      throw new ForbiddenException({
        code: ErrorCodes.FORBIDDEN,
        message: 'Acceso denegado: sin rol activo',
      });
    }

    // El JWT ya embebe el rol completo con sus permisos: lo usamos directo
    // para NO hacer un viaje extra a la BD en cada request (evita lag).
    // Coste: un cambio de permisos surte efecto al refrescar el token
    // (≤ expiración del access token).
    let roleDoc: any;
    if (
      user.role &&
      typeof user.role === 'object' &&
      (Array.isArray(user.role.permissions) || user.role.name)
    ) {
      roleDoc = user.role;
    } else {
      // Fallback: el token trae un string (puede ser el ID o el Nombre)
      let roleDocTemp;

      if (typeof user.role === 'string') {
        // Verificamos si es un ObjectId de Mongoose (24 caracteres hexadecimales)
        const isObjectId = /^[0-9a-fA-F]{24}$/.test(user.role);

        try {
          if (isObjectId) {
            roleDocTemp = await this.rolesService.findOne(user.role);
          } else {
            // Si no es un ID, asumimos que es el nombre (ej. "ADMIN") y usamos findByName
            roleDocTemp = await this.rolesService.findByName(user.role);
          }
        } catch {
          // Si findByName tampoco lo encuentra, lanzamos el error
          throw new ForbiddenException({
            code: ErrorCodes.FORBIDDEN,
            message: 'Rol inválido',
          });
        }
      } else if (user.role?._id || user.role?.id) {
        // Si por alguna razón llega un objeto parcial
        try {
          roleDocTemp = await this.rolesService.findOne(String(user.role._id || user.role.id));
        } catch {
          throw new ForbiddenException({
            code: ErrorCodes.FORBIDDEN,
            message: 'Rol inválido',
          });
        }
      }

      if (!roleDocTemp) {
        throw new ForbiddenException({
          code: ErrorCodes.FORBIDDEN,
          message: 'Rol inválido',
        });
      }

      roleDoc = roleDocTemp;
    }

    const hasAll = requiredPermissions.every((req) =>
      this.rolesService.hasPermission(roleDoc, req.resource, req.action),
    );

    if (!hasAll) {
      const missing = requiredPermissions
        .filter(
          (req) =>
            !this.rolesService.hasPermission(roleDoc, req.resource, req.action),
        )
        .map((req) => `${req.resource}:${req.action}`)
        .join(', ');
      throw new ForbiddenException({
        code: ErrorCodes.INSUFFICIENT_PERMISSIONS,
        message: `Permisos insuficientes (${missing})`,
      });
    }

    return true;
  }
}
