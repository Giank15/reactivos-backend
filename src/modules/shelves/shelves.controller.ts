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
    Inject,
    ParseIntPipe,
    DefaultValuePipe
} from '@nestjs/common';
import { ShelvesService } from './shelves.service.js';
import { CreateShelfDto } from './dto/create-shelf.dto.js';
import { UpdateShelfDto } from './dto/update-shelf.dto.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';

@ApiTags('shelves')
@Controller('shelves')
@UseGuards(JwtAuthGuard)
export class ShelvesController {
    constructor(@Inject(ShelvesService) private readonly shelvesService: ShelvesService) { }

    // ==================== PUBLIC ====================

    @Public()
    @Get('public')
    @ApiOperation({ summary: 'Get all public shelves' })
    findAllPublic(
        @Query('search') search?: string,
        @Query('buildingId') buildingId?: string,
    ) {
        return this.shelvesService.findAllPublic(buildingId, search);
    }

    @Public()
    @Get('public/:slug')
    @ApiOperation({ summary: 'Get a public shelves' })
    findOnePublic(@Param('slug') slug: string) {
        return this.shelvesService.findOnePublic(slug);
    }

    // ==================== ADMIN ====================

    @ApiBearerAuth()
    @Post()
    @ApiOperation({ summary: 'Post a shelf (Admin only)' })
    @Permissions({ resource: 'shelves', action: 'create' })
    create(@Body() dto: CreateShelfDto) {
        return this.shelvesService.create(dto);
    }

    @ApiBearerAuth()
    @Get()
    @ApiOperation({ summary: 'Get all shelves (Admin only)' })
    @Permissions({ resource: 'shelves', action: 'read' })
    findAll(
        @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
        @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
        @Query('search') search?: string,
        @Query('buildingName') buildingName?: string,
    ) {
        return this.shelvesService.findAll(page, limit, search, buildingName);
    }

    @ApiBearerAuth()
    @Get(':id')
    @ApiOperation({ summary: 'Get a shelf (Admin only)' })
    @Permissions({ resource: 'shelves', action: 'read' })
    findOne(@Param('id') id: string) {
        return this.shelvesService.findOne(id);
    }

    @ApiBearerAuth()
    @Put(':id')
    @ApiOperation({ summary: 'Put a shelf (Admin only)' })
    @Permissions({ resource: 'shelves', action: 'update' })
    update(@Param('id') id: string, @Body() dto: UpdateShelfDto) {
        return this.shelvesService.update(id, dto);
    }

    @ApiBearerAuth()
    @Delete(':id')
    @ApiOperation({ summary: 'Delete a shelf (Admin only)' })
    @Permissions({ resource: 'shelves', action: 'delete' })
    async remove(@Param('id') id: string) {
        await this.shelvesService.remove(id);
        return { message: 'Shelf deleted successfully' };
    }
}
