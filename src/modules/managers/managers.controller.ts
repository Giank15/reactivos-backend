import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Body,
    Param,
    Query,
    UseGuards,
    Inject
} from '@nestjs/common';
import { ManagersService } from './managers.service.js';
import { CreateManagerDto } from './dto/create-manager.dto.js';
import { UpdateManagerDto } from './dto/update-manager.dto.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';

@ApiTags('managers')
@Controller('managers')
@UseGuards(JwtAuthGuard)
export class ManagersController {
    constructor(@Inject(ManagersService) private readonly managersService: ManagersService) { }

    // ==================== PUBLIC ====================

    @Public()
    @Get('public')
    @ApiOperation({ summary: 'Get all public managers' })
    findAllPublic() {
        return this.managersService.findAllPublic();
    }

    @Public()
    @Get('public/:slug')
    @ApiOperation({ summary: 'Get a public manager' })
    findOnePublic(@Param('slug') slug: string) {
        return this.managersService.findOnePublic(slug);
    }

    // ==================== ADMIN ====================

    @ApiBearerAuth()
    @Post()
    @ApiOperation({ summary: 'Post a manager (Admin only)' })
    @Permissions({ resource: 'managers', action: 'create' })
    create(@Body() dto: CreateManagerDto) {
        return this.managersService.create(dto);
    }

    @ApiBearerAuth()
    @Get()
    @ApiOperation({ summary: 'Get all managers (Admin only)' })
    @Permissions({ resource: 'managers', action: 'read' })
    findAll(
        @Query('page') page?: string,
        @Query('limit') limit?: string,
        @Query('search') search?: string,
    ) {
        return this.managersService.findAll(
            page ? parseInt(page, 10) : 1,
            limit ? parseInt(limit, 10) : 50,
            search,
        );
    }

    @ApiBearerAuth()
    @Get(':id')
    @ApiOperation({ summary: 'Get a manager (Admin only)' })
    @Permissions({ resource: 'managers', action: 'read' })
    findOne(@Param('id') id: string) {
        return this.managersService.findOne(id);
    }

    @ApiBearerAuth()
    @Put(':id')
    @ApiOperation({ summary: 'Put a manager (Admin only)' })
    @Permissions({ resource: 'managers', action: 'update' })
    update(@Param('id') id: string, @Body() dto: UpdateManagerDto) {
        return this.managersService.update(id, dto);
    }

    @ApiBearerAuth()
    @Delete(':id')
    @ApiOperation({ summary: 'Delete a manager (Admin only)' })
    @Permissions({ resource: 'managers', action: 'delete' })
    async remove(@Param('id') id: string) {
        await this.managersService.remove(id);
        return { message: 'Manager deleted successfully' };
    }
}
