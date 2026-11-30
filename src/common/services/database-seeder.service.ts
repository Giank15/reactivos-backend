import { Injectable, OnApplicationBootstrap, Logger, Inject, forwardRef } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RolesService } from '../../modules/roles/roles.service.js';
import { User } from '../../modules/users/schemas/user.schema.js';
import { Role } from '../../modules/roles/schemas/role.schema.js';
import { HashService } from '../../security/hash.service.js';

// Roles de sistema. Sus permisos usan el catálogo de turismo
// (offers, trainings, events, destinations) más users/roles.
// ADMIN además es super-usuario.
const CONTENT_MODULES = [
  'gallery',
  'gallery-labels',
  'buildings',
  'managers',
  'reagents',
  'shelves',
  'tools',
  'roles',
  'users',
];
const ALL_ACTIONS = ['create', 'read', 'update', 'delete'];

const DEFAULT_ROLES = [
  {
    name: 'ADMIN',
    description: 'Administrador del sistema — acceso total',
    permissions: [
      { resource: 'users', actions: ALL_ACTIONS },
      { resource: 'roles', actions: ALL_ACTIONS },
      ...CONTENT_MODULES.map((resource) => ({ resource, actions: ALL_ACTIONS })),
    ],
  },
  {
    name: 'EDITOR',
    description: 'Editor — gestiona el contenido turístico',
    permissions: [
      ...CONTENT_MODULES.map((resource) => ({
        resource,
        actions: ['create', 'read', 'update'],
      })),
    ],
  },
  {
    name: 'USER',
    description: 'Usuario estándar — acceso de solo lectura limitado',
    permissions: [
      ...CONTENT_MODULES.map((resource) => ({ resource, actions: ['read'] })),
    ],
  },
];

@Injectable()
export class DatabaseSeederService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DatabaseSeederService.name);

  constructor(
    @Inject(forwardRef(() => RolesService))
    private readonly rolesService: RolesService,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Role.name) private readonly roleModel: Model<Role>,
    @Inject(forwardRef(() => HashService))
    private readonly hashService: HashService,
  ) { }

  async onApplicationBootstrap() {
    // We check an environment variable to toggle this on/off. By default, it's ON.
    const shouldRun = process.env.RUN_MIGRATIONS !== 'false';
    if (!shouldRun) {
      this.logger.log('Seeder skipped because RUN_MIGRATIONS=false');
      return;
    }

    this.logger.log('Starting roles seeding and migration...');

    try {
      // 1. Seed system roles (upsert) and migrate string roles to ObjectId.
      for (const roleDef of DEFAULT_ROLES) {
        // Upsert directo: garantiza isSystem=true y permisos actualizados
        // sin chocar con las protecciones de RolesService.
        const role = await this.roleModel.findOneAndUpdate(
          { name: roleDef.name },
          {
            $set: {
              name: roleDef.name,
              description: roleDef.description,
              permissions: roleDef.permissions,
              isSystem: true,
            },
          },
          { new: true, upsert: true },
        );

        // Migrate string users
        const result = await this.userModel.updateMany(
          { role: roleDef.name },
          { $set: { role: (role as any)._id } },
        );
        if (result.modifiedCount > 0) {
          this.logger.log(
            `Migrated ${result.modifiedCount} users with role '${roleDef.name}' to ObjectId`,
          );
        }
      }

      // 2. Create default admin if not exists
      const adminEmail =
        process.env.INITIAL_ADMIN_EMAIL || 'admin@ktamaran.com';
      const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;
      const existingAdmin = await this.userModel.findOne({ email: adminEmail });

      if (!existingAdmin) {
        if (!adminPassword) {
          throw new Error(
            'INITIAL_ADMIN_PASSWORD is required to create the initial administrator',
          );
        }
        this.logger.log(`Default admin not found. Creating ${adminEmail}...`);
        const adminRole = await this.rolesService.findByName('ADMIN');

        if (adminRole) {
          const hashedPassword = await this.hashService.hash(adminPassword);
          await this.userModel.create({
            email: adminEmail,
            password: hashedPassword,
            firstName: 'Admin',
            lastName: 'System',
            role: (adminRole as any)._id,
            isActive: true,
            requiresPasswordChange: true,
          });
          this.logger.log(`Default admin created: ${adminEmail}`);
        } else {
          this.logger.warn('Could not create default admin: ADMIN role not found');
        }
      } else {
        this.logger.log(`Default admin already exists: ${adminEmail}`);
      }

      this.logger.log('Seeding and migrations completed successfully.');
    } catch (error) {
      this.logger.error('Error during database seeding and migration:', error);
    }
  }
}
