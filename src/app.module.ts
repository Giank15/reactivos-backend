import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { PaginationModule } from './pagination/pagination.module.js';
import { StorageModule } from './storage/storage.module.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { PermissionsGuard } from './common/guards/permissions.guard.js';
import { CorrelationIdMiddleware } from './common/middleware/correlation-id.middleware.js';
// Modules
import { AuthModule } from './modules/auth/auth.module.js';
import { GalleryModule } from './modules/gallery/gallery.module.js';
import { GalleryLabelsModule } from './modules/gallery-labels/gallery-labels.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { BuildingsModule } from './modules/buildings/buildings.module.js';
import { ManagersModule } from './modules/managers/managers.module.js';
import { ReagentsModule } from './modules/reagents/reagents.module.js';
import { RolesModule } from './modules/roles/roles.module.js';
import { SecurityModule } from './modules/security/security.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { ShelvesModule } from './modules/shelves/shelves.module.js';
import { ToolsModule } from './modules/tools/tools.module.js';

import {
  GalleryLabel,
  GalleryLabelSchema,
} from './modules/gallery-labels/schemas/gallery-label.schema.js';
import { DatabaseSeederModule } from './common/services/database-seeder.module.js';
import { HashService } from './security/hash.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    MongooseModule.forRoot(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/ktamaran',
    ),
    MongooseModule.forFeature([
      { name: GalleryLabel.name, schema: GalleryLabelSchema },
    ]),
    ThrottlerModule.forRoot([
      {
        ttl: parseInt(process.env.THROTTLE_TTL || '60000', 10),
        limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10),
      },
    ]),
    AuthModule,
    PaginationModule,
    SecurityModule,
    StorageModule,
    // Modules
    GalleryModule,
    GalleryLabelsModule,
    HealthModule,
    BuildingsModule,
    ManagersModule,
    ReagentsModule,
    RolesModule,
    ShelvesModule,
    ToolsModule,
    UsersModule,

    DatabaseSeederModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    HashService,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CorrelationIdMiddleware).forRoutes('*');
  }
}
