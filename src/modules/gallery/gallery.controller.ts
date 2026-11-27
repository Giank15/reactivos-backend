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
import { GalleryService } from './gallery.service.js';
import { CreateGalleryDto } from './dto/create-gallery.dto.js';
import { UpdateGalleryDto } from './dto/update-gallery.dto.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';

@ApiTags('gallery')
@Controller('gallery')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GalleryController {
  constructor(@Inject(GalleryService) private readonly galleryService: GalleryService) { }

  // ==================== PUBLIC ====================

  @Public()
  @Get('public')
  @ApiOperation({ summary: 'Get all public gallery' })
  findAllPublic(
    @Query('label') label?: string,
  ) {
    return this.galleryService.findAllPublic(label);
  }

  @Public()
  @Get('public/:slug')
  @ApiOperation({ summary: 'Get a public image' })
  findOnePublic(@Param('slug') slug: string) {
    return this.galleryService.findOnePublic(slug);
  }

  // ==================== ADMIN ====================

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Post an image (Admin only)' })
  @Permissions({ resource: 'gallery', action: 'create' })
  create(@Body() dto: CreateGalleryDto) {
    return this.galleryService.create(dto);
  }

  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: 'Get all gallery (Admin only)' })
  @Permissions({ resource: 'gallery', action: 'read' })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    return this.galleryService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 50,
      search,
    );
  }

  @ApiBearerAuth()
  @Get(':id')
  @ApiOperation({ summary: 'Get an image (Admin only)' })
  @Permissions({ resource: 'gallery', action: 'read' })
  findOne(@Param('id') id: string) {
    return this.galleryService.findOne(id);
  }

  @ApiBearerAuth()
  @Put(':id')
  @ApiOperation({ summary: 'Put an image (Admin only)' })
  @Permissions({ resource: 'gallery', action: 'update' })
  update(@Param('id') id: string, @Body() dto: UpdateGalleryDto) {
    return this.galleryService.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete(':id')
  @ApiOperation({ summary: 'Delete an image (Admin only)' })
  @Permissions({ resource: 'gallery', action: 'delete' })
  async remove(@Param('id') id: string) {
    await this.galleryService.remove(id);
    return { message: 'Gallery entry deleted successfully' };
  }
}