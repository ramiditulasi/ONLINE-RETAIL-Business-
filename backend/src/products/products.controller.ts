import {
  BadRequestException, Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put,
  UploadedFiles, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AuthGuard, Roles } from '../auth/auth.guard';
import { ProductsService } from './products.service';
import { CreateProductDto, RemoveImageDto, UpdateProductDto, UpdateStockDto } from './dto';

@Controller()
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  // ── Public storefront ──
  @Get('products')
  list() {
    return this.products.list(false);
  }

  @Get('products/:id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.products.get(id, false);
  }

  // ── Admin ──
  @Get('admin/products')
  @UseGuards(AuthGuard) @Roles('admin')
  listAll() {
    return this.products.list(true);
  }

  @Post('admin/products')
  @UseGuards(AuthGuard) @Roles('admin')
  create(@Body() dto: CreateProductDto) {
    return this.products.create(dto);
  }

  @Patch('admin/products/:id')
  @UseGuards(AuthGuard) @Roles('admin')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProductDto) {
    return this.products.update(id, dto);
  }

  /** Set/replace stock per size (adds new sizes too). */
  @Put('admin/products/:id/stock')
  @UseGuards(AuthGuard) @Roles('admin')
  stock(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStockDto) {
    return this.products.updateStock(id, dto.variants);
  }

  @Post('admin/products/:id/images')
  @UseGuards(AuthGuard) @Roles('admin')
  @UseInterceptors(
    FilesInterceptor('files', 8, {
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) =>
        /^image\/(jpeg|png|webp)$/.test(file.mimetype)
          ? cb(null, true)
          : cb(new BadRequestException('Only JPG, PNG or WEBP images allowed'), false),
    }),
  )
  upload(@Param('id', ParseUUIDPipe) id: string, @UploadedFiles() files: Express.Multer.File[]) {
    if (!files?.length) throw new BadRequestException('No files uploaded');
    return this.products.addImages(id, files);
  }

  @Delete('admin/products/:id/images')
  @UseGuards(AuthGuard) @Roles('admin')
  removeImage(@Param('id', ParseUUIDPipe) id: string, @Body() dto: RemoveImageDto) {
    return this.products.removeImage(id, dto.url);
  }

  /** Permanently deletes the product. Past orders keep their own copy of name, size, price and photo. */
  @Delete('admin/products/:id')
  @UseGuards(AuthGuard) @Roles('admin')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.products.remove(id);
  }
}
