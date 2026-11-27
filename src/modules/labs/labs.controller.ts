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
import { LabsService } from './labs.service.js';
import { CreateLabDto } from './dto/create-lab.dto.js';
import { UpdateLabDto } from './dto/update-lab.dto.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';

@ApiTags('labs')
@Controller('labs')
@UseGuards(JwtAuthGuard)
export class LabsController {
    constructor(@Inject(LabsService) private readonly labsService: LabsService) { }

    // ==================== PUBLIC ====================

    @Public()
    @Get('public')
    @ApiOperation({ summary: 'Get all public Labs' })
    findAllPublic() {
        return this.labsService.findAllPublic();
    }

    @Public()
    @Get('public/:slug')
    @ApiOperation({ summary: 'Get a public Lab' })
    findOnePublic(@Param('slug') slug: string) {
        return this.labsService.findOnePublic(slug);
    }

    // ==================== ADMIN ====================

    @ApiBearerAuth()
    @Post()
    @ApiOperation({ summary: 'Post a lab (Admin only)' })
    @Permissions({ resource: 'labs', action: 'create' })
    create(@Body() dto: CreateLabDto) {
        return this.labsService.create(dto);
    }

    @ApiBearerAuth()
    @Get()
    @ApiOperation({ summary: 'Get all labs (Admin only)' })
    @Permissions({ resource: 'labs', action: 'read' })
    findAll(
        @Query('page') page?: string,
        @Query('limit') limit?: string,
        @Query('search') search?: string,
    ) {
        return this.labsService.findAll(
            page ? parseInt(page, 10) : 1,
            limit ? parseInt(limit, 10) : 50,
            search,
        );
    }

    @ApiBearerAuth()
    @Get(':id')
    @ApiOperation({ summary: 'Get a lab (Admin only)' })
    @Permissions({ resource: 'labs', action: 'read' })
    findOne(@Param('id') id: string) {
        return this.labsService.findOne(id);
    }

    @ApiBearerAuth()
    @Put(':id')
    @ApiOperation({ summary: 'Put a lab (Admin only)' })
    @Permissions({ resource: 'labs', action: 'update' })
    update(@Param('id') id: string, @Body() dto: UpdateLabDto) {
        return this.labsService.update(id, dto);
    }

    @ApiBearerAuth()
    @Delete(':id')
    @ApiOperation({ summary: 'Delete a lab (Admin only)' })
    @Permissions({ resource: 'labs', action: 'delete' })
    async remove(@Param('id') id: string) {
        await this.labsService.remove(id);
        return { message: 'Lab deleted successfully' };
    }
}
