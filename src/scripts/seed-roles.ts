import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { RolesService } from '../modules/roles/roles.service.js';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { getModelToken } from '@nestjs/mongoose';
import { User } from '../modules/users/schemas/user.schema.js';
import { Logger } from '@nestjs/common';

const DEFAULT_ROLES = [
  {
    name: 'ADMIN',
    description: 'System Administrator',
    permissions: [
      { resource: 'users', actions: ['create', 'read', 'update', 'delete'] },
      { resource: 'content', actions: ['create', 'read', 'update', 'delete'] },
      { resource: 'settings', actions: ['create', 'read', 'update', 'delete'] },
      { resource: 'analytics', actions: ['read'] },
      { resource: 'reports', actions: ['read', 'create'] },
      { resource: 'roles', actions: ['create', 'read', 'update', 'delete'] },
      { resource: 'subscriptions', actions: ['create', 'read', 'update', 'delete'] },
      { resource: 'clients', actions: ['create', 'read', 'update', 'delete'] },
      { resource: 'websites', actions: ['create', 'read', 'update', 'delete'] },
      { resource: 'qrcodes', actions: ['create', 'read', 'update', 'delete'] },
    ]
  },
  {
    name: 'EDITOR',
    description: 'Content Editor',
    permissions: [
      { resource: 'users', actions: ['read'] },
      { resource: 'content', actions: ['create', 'read', 'update'] },
      { resource: 'settings', actions: ['read'] },
      { resource: 'analytics', actions: ['read'] },
      { resource: 'reports', actions: ['read'] },
      { resource: 'clients', actions: ['read'] },
      { resource: 'websites', actions: ['read', 'update'] },
      { resource: 'qrcodes', actions: ['read', 'update'] }
    ]
  },
  {
    name: 'USER',
    description: 'Regular User',
    permissions: [
      { resource: 'content', actions: ['read'] },
      { resource: 'settings', actions: ['read'] }
    ]
  }
];

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const logger = new Logger('SeedRoles');
  const rolesService = app.get(RolesService);
  const userModel = app.get<Model<any>>(getModelToken(User.name));

  logger.log('Starting roles seeding and migration...');

  for (const roleDef of DEFAULT_ROLES) {
    let role = await rolesService.findByName(roleDef.name);
    if (!role) {
      logger.log(`Creating role: ${roleDef.name}`);
      role = await rolesService.create(roleDef as any);
    } else {
      logger.log(`Role already exists: ${roleDef.name}`);
      // Optionally update permissions for existing role
      await rolesService.update((role as any)._id as string, { permissions: roleDef.permissions } as any);
    }

    // Migrate string users
    const result = await userModel.updateMany(
      { role: roleDef.name },
      { $set: { role: (role as any)._id } }
    );
    logger.log(`Migrated ${result.modifiedCount} users with role string '${roleDef.name}' to ObjectId`);
  }

  logger.log('Seeding complete.');
  await app.close();
}

bootstrap().catch(err => {
  console.error(err);
  process.exit(1);
});
