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
import { ToolsService } from './tools.service.js';
import { CreateToolDto } from './dto/create-tool.dto.js';
import { UpdateToolDto } from './dto/update-tool.dto.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';

@ApiTags('tools')
@Controller('tools')
@UseGuards(JwtAuthGuard)
export class ToolsController {
    constructor(@Inject(ToolsService) private readonly toolsService: ToolsService) { }

    // ==================== PUBLIC ====================

    @Public()
    @Get('public')
    @ApiOperation({ summary: 'Get all public tools' })
    findAllPublic(
        @Query('search') search?: string,
        @Query('type') type?: string,
        @Query('material') material?: string,
    ) {
        return this.toolsService.findAllPublic(search, type, material);
    }

    @Public()
    @Get('public/:slug')
    @ApiOperation({ summary: 'Get a public tool' })
    findOnePublic(@Param('slug') slug: string) {
        return this.toolsService.findOnePublic(slug);
    }

    // ==================== ADMIN ====================

    @ApiBearerAuth()
    @Post()
    @ApiOperation({ summary: 'Post a tool (Admin only)' })
    @Permissions({ resource: 'tools', action: 'create' })
    create(@Body() dto: CreateToolDto) {
        return this.toolsService.create(dto);
    }

    @ApiBearerAuth()
    @Get()
    @ApiOperation({ summary: 'Get all tools (Admin only)' })
    @Permissions({ resource: 'tools', action: 'read' })
    findAll(
        @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
        @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
        @Query('search') search?: string,
        @Query('type') type?: string,
        @Query('material') material?: string,
    ) {
        return this.toolsService.findAll(page, limit, search, type, material);
    }

    @ApiBearerAuth()
    @Get(':id')
    @ApiOperation({ summary: 'Get a tool (Admin only)' })
    @Permissions({ resource: 'tools', action: 'read' })
    findOne(@Param('id') id: string) {
        return this.toolsService.findOne(id);
    }

    @ApiBearerAuth()
    @Put(':id')
    @ApiOperation({ summary: 'Put a tool (Admin only)' })
    @Permissions({ resource: 'tools', action: 'update' })
    update(@Param('id') id: string, @Body() dto: UpdateToolDto) {
        return this.toolsService.update(id, dto);
    }

    @ApiBearerAuth()
    @Delete(':id')
    @ApiOperation({ summary: 'Delete a tool (Admin only)' })
    @Permissions({ resource: 'tools', action: 'delete' })
    async remove(@Param('id') id: string) {
        await this.toolsService.remove(id);
        return { message: 'Tool deleted successfully' };
    }
}
