import {
    Injectable,
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Inject,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY, Role } from '../constants/roles.enum.js';
import { ErrorCodes } from '../constants/error-codes.js';

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(@Inject(Reflector) private reflector: Reflector) { }

    canActivate(context: ExecutionContext): boolean {
        const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        if (!requiredRoles || requiredRoles.length === 0) return true;

        const { user } = context.switchToHttp().getRequest();
        if (!user) {
            throw new ForbiddenException({
                code: ErrorCodes.FORBIDDEN,
                message: 'Access denied',
            });
        }

        const userRoleName = typeof user.role === 'string' ? user.role : user.role?.name;
        const hasRole = requiredRoles.some((role) => userRoleName === role);
        if (!hasRole) {
            throw new ForbiddenException({
                code: ErrorCodes.INSUFFICIENT_PERMISSIONS,
                message: 'Insufficient permissions',
            });
        }

        return true;
    }
}
