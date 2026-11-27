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
import { ReagentsService } from './reagents.service.js';
import { CreateReagentDto } from './dto/create-reagent.dto.js';
import { UpdateReagentDto } from './dto/update-reagent.dto.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';

@ApiTags('reagents')
@Controller('reagents')
@UseGuards(JwtAuthGuard)
export class ReagentsController {
    constructor(@Inject(ReagentsService) private readonly reagentsService: ReagentsService) { }

    // ==================== PUBLIC ====================

    @Public()
    @Get('public')
    @ApiOperation({ summary: 'Get all public reagents' })
    findAllPublic() {
        return this.reagentsService.findAllPublic();
    }

    @Public()
    @Get('public/:slug')
    @ApiOperation({ summary: 'Get a public reagent' })
    findOnePublic(@Param('slug') slug: string) {
        return this.reagentsService.findOnePublic(slug);
    }

    // ==================== ADMIN ====================

    @ApiBearerAuth()
    @Post()
    @ApiOperation({ summary: 'Post a reagent (Admin only)' })
    @Permissions({ resource: 'reagents', action: 'create' })
    create(@Body() dto: CreateReagentDto) {
        return this.reagentsService.create(dto);
    }

    @ApiBearerAuth()
    @Get()
    @ApiOperation({ summary: 'Get all reagents (Admin only)' })
    @Permissions({ resource: 'reagents', action: 'read' })
    findAll(
        @Query('page') page?: string,
        @Query('limit') limit?: string,
        @Query('search') search?: string,
        @Query('classification') classification?: string,
    ) {
        return this.reagentsService.findAll(
            page ? parseInt(page, 10) : 1,
            limit ? parseInt(limit, 10) : 50,
            search,
            classification,
        );
    }

    @ApiBearerAuth()
    @Get(':id')
    @ApiOperation({ summary: 'Get a reagent (Admin only)' })
    @Permissions({ resource: 'reagents', action: 'read' })
    findOne(@Param('id') id: string) {
        return this.reagentsService.findOne(id);
    }

    @ApiBearerAuth()
    @Put(':id')
    @ApiOperation({ summary: 'Put a reagent (Admin only)' })
    @Permissions({ resource: 'reagents', action: 'update' })
    update(@Param('id') id: string, @Body() dto: UpdateReagentDto) {
        return this.reagentsService.update(id, dto);
    }

    @ApiBearerAuth()
    @Delete(':id')
    @ApiOperation({ summary: 'Delete a reagent (Admin only)' })
    @Permissions({ resource: 'reagents', action: 'delete' })
    async remove(@Param('id') id: string) {
        await this.reagentsService.remove(id);
        return { message: 'Reagent deleted successfully' };
    }
}
