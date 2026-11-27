import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
  Inject,
} from '@nestjs/common';
import { RolesService } from './roles.service.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Permissions } from '../../common/decorators/permissions.decorator.js';

@ApiTags('roles')
@Controller('roles')
export class RolesController {
  constructor(@Inject(RolesService) private readonly rolesService: RolesService) { }

  /** Catálogo de módulos/acciones para construir la UI de permisos. */
  @ApiBearerAuth()
  @Get('modules')
  @ApiOperation({ summary: 'Get all modules/actions (Admin only)' })
  @Permissions({ resource: 'roles', action: 'read' })
  getModules() {
    return this.rolesService.getModulesCatalog();
  }

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Post a role (Admin only)' })
  @Permissions({ resource: 'roles', action: 'create' })
  create(@Body() createRoleDto: CreateRoleDto) {
    return this.rolesService.create(createRoleDto);
  }

  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: 'Get all roles (Admin only)' })
  @Permissions({ resource: 'roles', action: 'read' })
  findAll() {
    return this.rolesService.findAll();
  }

  @ApiBearerAuth()
  @Get(':id')
  @ApiOperation({ summary: 'Get a role (Admin only)' })
  @Permissions({ resource: 'roles', action: 'read' })
  findOne(@Param('id') id: string) {
    return this.rolesService.findOne(id);
  }

  @ApiBearerAuth()
  @Put(':id')
  @ApiOperation({ summary: 'Put a role (Admin only)' })
  @Permissions({ resource: 'roles', action: 'update' })
  update(@Param('id') id: string, @Body() updateRoleDto: UpdateRoleDto) {
    return this.rolesService.update(id, updateRoleDto);
  }

  @ApiBearerAuth()
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a role (Admin only)' })
  @Permissions({ resource: 'roles', action: 'delete' })
  remove(@Param('id') id: string) {
    return this.rolesService.remove(id);
  }
}
