import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Param,
    Body,
    Query,
    Inject,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Permissions } from '../../common/decorators/permissions.decorator.js';

@ApiTags('users')
@Controller('users')
export class UsersController {
    constructor(@Inject(UsersService) private readonly usersService: UsersService) { }

    @ApiBearerAuth()
    @Post()
    @ApiOperation({ summary: 'Post an user (Admin only)' })
    @Permissions({ resource: 'users', action: 'create' })
    create(@Body() dto: CreateUserDto) {
        return this.usersService.create(dto);
    }

    @ApiBearerAuth()
    @Get()
    @ApiOperation({ summary: 'Get all users (Admin only)' })
    @Permissions({ resource: 'users', action: 'read' })
    findAll(
        @Query('page') page?: string,
        @Query('limit') limit?: string,
        @Query('search') search?: string,
        @Query('role') role?: string,
        @Query('status') status?: string,
        @Query('dateFrom') dateFrom?: string,
        @Query('dateTo') dateTo?: string,
    ) {
        return this.usersService.findAll(
            parseInt(page || '1', 10),
            parseInt(limit || '10', 10),
            search,
            role,
            status,
            dateFrom,
            dateTo
        );
    }

    @ApiBearerAuth()
    @Get(':id')
    @ApiOperation({ summary: 'Get an user (Admin only)' })
    @Permissions({ resource: 'users', action: 'read' })
    findOne(@Param('id') id: string) {
        return this.usersService.findById(id);
    }

    @ApiBearerAuth()
    @Patch(':id')
    @ApiOperation({ summary: 'Patch an user (Admin only)' })
    @Permissions({ resource: 'users', action: 'update' })
    update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
        return this.usersService.update(id, dto);
    }

    @ApiBearerAuth()
    @Delete(':id')
    @ApiOperation({ summary: 'Delete an user (Admin only)' })
    @Permissions({ resource: 'users', action: 'delete' })
    remove(@Param('id') id: string) {
        return this.usersService.remove(id);
    }
}
