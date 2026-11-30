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
import { BuildingsService } from './buildings.service.js';
import { CreateBuildingDto } from './dto/create-building.dto.js';
import { UpdateBuildingDto } from './dto/update-building.dto.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';

@ApiTags('buildings')
@Controller('buildings')
@UseGuards(JwtAuthGuard)
export class BuildingsController {
    constructor(@Inject(BuildingsService) private readonly buildingsService: BuildingsService) { }

    // ==================== PUBLIC ====================

    @Public()
    @Get('public')
    @ApiOperation({ summary: 'Get all public buildings' })
    findAllPublic(
        @Query('search') search?: string,
        @Query('type') type?: string,
    ) {
        return this.buildingsService.findAllPublic(search, type);
    }

    @Public()
    @Get('public/:slug')
    @ApiOperation({ summary: 'Get a public building' })
    findOnePublic(@Param('slug') slug: string) {
        return this.buildingsService.findOnePublic(slug);
    }

    // ==================== ADMIN ====================

    @ApiBearerAuth()
    @Post()
    @ApiOperation({ summary: 'Post a building (Admin only)' })
    @Permissions({ resource: 'buildings', action: 'create' })
    create(@Body() dto: CreateBuildingDto) {
        return this.buildingsService.create(dto);
    }

    @ApiBearerAuth()
    @Get()
    @ApiOperation({ summary: 'Get all buildings (Admin only)' })
    @Permissions({ resource: 'buildings', action: 'read' })
    findAll(
        @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
        @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
        @Query('search') search?: string,
        @Query('type') type?: string,
    ) {
        return this.buildingsService.findAll(page, limit, search, type);
    }

    @ApiBearerAuth()
    @Get(':id')
    @ApiOperation({ summary: 'Get a building (Admin only)' })
    @Permissions({ resource: 'buildings', action: 'read' })
    findOne(@Param('id') id: string) {
        return this.buildingsService.findOne(id);
    }

    @ApiBearerAuth()
    @Put(':id')
    @ApiOperation({ summary: 'Put a building (Admin only)' })
    @Permissions({ resource: 'buildings', action: 'update' })
    update(@Param('id') id: string, @Body() dto: UpdateBuildingDto) {
        return this.buildingsService.update(id, dto);
    }

    @ApiBearerAuth()
    @Delete(':id')
    @ApiOperation({ summary: 'Delete a building (Admin only)' })
    @Permissions({ resource: 'buildings', action: 'delete' })
    async remove(@Param('id') id: string) {
        await this.buildingsService.remove(id);
        return { message: 'Building deleted successfully' };
    }
}
