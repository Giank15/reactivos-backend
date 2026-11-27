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
} from '@nestjs/common';
import { GalleryLabelsService } from './gallery-labels.service.js';
import { CreateGalleryLabelDto } from './dto/create-gallery-label.dto.js';
import { UpdateGalleryLabelDto } from './dto/update-gallery-label.dto.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';

@ApiTags('gallery-labels')
@Controller('gallery-labels')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GalleryLabelsController {
  constructor(@Inject(GalleryLabelsService) private readonly galleryLabelsService: GalleryLabelsService) { }

  // ==================== PUBLIC ====================

  @Public()
  @Get('public')
  @ApiOperation({ summary: 'Get all public gallery labels' })
  findAllPublic() {
    return this.galleryLabelsService.findAllPublic();
  }

  @Public()
  @Get('public/:slug')
  @ApiOperation({ summary: 'Get a public gallery label' })
  findOnePublic(@Param('slug') slug: string) {
    return this.galleryLabelsService.findOnePublic(slug);
  }

  // ==================== ADMIN ====================

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Post a gallery label (Admin only)' })
  @Permissions({ resource: 'gallery-labels', action: 'create' })
  create(@Body() dto: CreateGalleryLabelDto) {
    return this.galleryLabelsService.create(dto);
  }

  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: 'Get all gallery labels (Admin only)' })
  @Permissions({ resource: 'gallery-labels', action: 'read' })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    return this.galleryLabelsService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 50,
      search,
    );
  }

  @ApiBearerAuth()
  @Get(':id')
  @ApiOperation({ summary: 'Get a gallery label (Admin only)' })
  @Permissions({ resource: 'gallery-labels', action: 'read' })
  findOne(@Param('id') id: string) {
    return this.galleryLabelsService.findOne(id);
  }

  @ApiBearerAuth()
  @Put(':id')
  @ApiOperation({ summary: 'Put a gallery label (Admin only)' })
  @Permissions({ resource: 'gallery-labels', action: 'update' })
  update(@Param('id') id: string, @Body() dto: UpdateGalleryLabelDto) {
    return this.galleryLabelsService.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a gallery label (Admin only)' })
  @Permissions({ resource: 'gallery-labels', action: 'delete' })
  async remove(@Param('id') id: string) {
    await this.galleryLabelsService.remove(id);
    return { message: 'Gallery label deleted successfully' };
  }
}
