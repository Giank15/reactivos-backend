import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Inject, forwardRef
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role, RoleDocument } from './schemas/role.schema.js';
import { User, UserDocument } from '../users/schemas/user.schema.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import {
  PERMISSION_ACTIONS,
  ACTION_LABELS,
} from '../../common/constants/permissions.constants.js';
import { PermissionDiscoveryService } from '../../common/services/permission-discovery.service.js';

export interface RoleWithMeta {
  _id: string;
  name: string;
  description?: string;
  permissions: { resource: string; actions: string[] }[];
  isSystem: boolean;
  userCount: number;
  createdAt?: Date;
  updatedAt?: Date;
}

@Injectable()
export class RolesService {
  constructor(
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @Inject(forwardRef(() => PermissionDiscoveryService))
    private readonly permissionDiscovery: PermissionDiscoveryService,
  ) { }

  /**
   * Valida que cada `resource` corresponda a un módulo realmente protegido
   * en la app (descubierto en tiempo de ejecución). Evita guardar permisos
   * para módulos inexistentes.
   */
  private validatePermissions(
    permissions?: { resource: string; actions: string[] }[],
  ): void {
    if (!permissions) return;
    for (const perm of permissions) {
      if (!this.permissionDiscovery.isValidModule(perm.resource)) {
        const valid = this.permissionDiscovery
          .getModules()
          .map((m) => m.id)
          .join(', ');
        throw new BadRequestException(
          `Módulo desconocido: "${perm.resource}". Módulos válidos: ${valid}`,
        );
      }
    }
  }

  async create(createRoleDto: CreateRoleDto): Promise<Role> {
    const name = createRoleDto.name.toUpperCase().trim();
    const existing = await this.roleModel.findOne({ name });
    if (existing) {
      throw new ConflictException('Ya existe un rol con ese nombre');
    }
    this.validatePermissions(createRoleDto.permissions);
    const newRole = new this.roleModel({
      ...createRoleDto,
      name,
      isSystem: false,
    });
    return newRole.save();
  }

  /**
   * Devuelve todos los roles enriquecidos con el número de usuarios asignados.
   */
  async findAll(): Promise<RoleWithMeta[]> {
    const roles = await this.roleModel.find().sort({ isSystem: -1, name: 1 }).lean();

    const counts = await this.userModel.aggregate<{
      _id: any;
      count: number;
    }>([{ $group: { _id: '$role', count: { $sum: 1 } } }]);

    const countMap = new Map<string, number>(
      counts.map((c) => [String(c._id), c.count]),
    );

    return roles.map((r: any) => ({
      _id: String(r._id),
      name: r.name,
      description: r.description,
      permissions: r.permissions ?? [],
      isSystem: !!r.isSystem,
      userCount: countMap.get(String(r._id)) ?? 0,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));
  }

  async findOne(id: string): Promise<Role> {
    const role = await this.roleModel.findById(id).exec();
    if (!role) {
      throw new NotFoundException(`Rol #${id} no encontrado`);
    }
    return role;
  }

  async findByName(name: string): Promise<Role | null> {
    return this.roleModel.findOne({ name: name.toUpperCase() }).exec();
  }

  async update(id: string, updateRoleDto: UpdateRoleDto): Promise<Role> {
    const role = await this.findOne(id);

    this.validatePermissions(updateRoleDto.permissions);

    if (updateRoleDto.name) {
      const newName = updateRoleDto.name.toUpperCase().trim();

      // Los roles de sistema no se pueden renombrar.
      if (role.isSystem && newName !== role.name) {
        throw new BadRequestException(
          'No se puede renombrar un rol de sistema',
        );
      }

      const existing = await this.roleModel.findOne({
        name: newName,
        _id: { $ne: id },
      });
      if (existing) {
        throw new ConflictException('Ya existe un rol con ese nombre');
      }
      updateRoleDto.name = newName;
    }

    const updatedRole = await this.roleModel
      .findByIdAndUpdate(id, updateRoleDto, { new: true, runValidators: true })
      .exec();

    if (!updatedRole) {
      throw new NotFoundException(`Rol #${id} no encontrado`);
    }
    return updatedRole;
  }

  async remove(id: string): Promise<void> {
    const role = await this.findOne(id);

    if (role.isSystem) {
      throw new ConflictException(
        'No se puede eliminar un rol de sistema (ADMIN, EDITOR, USER)',
      );
    }

    const usersWithRole = await this.userModel.countDocuments({ role: id });
    if (usersWithRole > 0) {
      throw new ConflictException(
        `No se puede eliminar: ${usersWithRole} usuario(s) tienen este rol asignado. Reasígnalos primero.`,
      );
    }

    const deletedRole = await this.roleModel.findByIdAndDelete(id).exec();
    if (!deletedRole) {
      throw new NotFoundException(`Rol #${id} no encontrado`);
    }
  }

  /**
   * Comprueba si un rol tiene permiso sobre un recurso/acción.
   * ADMIN siempre pasa (super-usuario).
   */
  hasPermission(role: Role, resource: string, action: string): boolean {
    if (!role) return false;
    if (role.name === 'ADMIN') return true;
    if (!role.permissions) return false;
    const modulePerms = role.permissions.find((p) => p.resource === resource);
    if (!modulePerms) return false;
    return modulePerms.actions.includes(action);
  }

  /**
   * Catálogo de módulos y acciones disponibles, para que el frontend
   * no tenga que hardcodear la lista.
   */
  getModulesCatalog() {
    return {
      modules: this.permissionDiscovery.getModules(),
      actions: PERMISSION_ACTIONS.map((id) => ({
        id,
        label: ACTION_LABELS[id],
      })),
    };
  }
}
