import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { CreateProductDto, UpdateProductDto, VariantDto } from './dto';

const BUCKET = 'product-images';
const SELECT = '*, variants:product_variants(id, size, stock)';

// A discount is either none (0) or between 5% and 90%.
function checkDiscount(d?: number) {
  if (d !== undefined && d !== 0 && (d < 5 || d > 90)) {
    throw new BadRequestException('Discount must be 0 (none) or between 5% and 90%.');
  }
}

@Injectable()
export class ProductsService {
  constructor(private readonly sb: SupabaseService) {}

  async list(includeInactive: boolean) {
    let q = this.sb.client.from('products').select(SELECT).order('created_at', { ascending: false });
    if (!includeInactive) q = q.eq('is_active', true);
    const { data, error } = await q;
    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async get(id: string, includeInactive: boolean) {
    let q = this.sb.client.from('products').select(SELECT).eq('id', id);
    if (!includeInactive) q = q.eq('is_active', true);
    const { data, error } = await q.maybeSingle();
    if (error) throw new BadRequestException(error.message);
    if (!data) throw new NotFoundException('Product not found');
    return data;
  }

  async create(dto: CreateProductDto) {
    checkDiscount(dto.discount_percent);
    const { variants, ...fields } = dto;
    const { data, error } = await this.sb.client.from('products').insert(fields).select().single();
    if (error) throw new BadRequestException(error.message);
    await this.updateStock(data.id, variants);
    return this.get(data.id, true);
  }

  async update(id: string, dto: UpdateProductDto) {
    checkDiscount(dto.discount_percent);
    const { error } = await this.sb.client.from('products').update(dto).eq('id', id);
    if (error) throw new BadRequestException(error.message);
    return this.get(id, true);
  }

  async updateStock(productId: string, variants: VariantDto[]) {
    const rows = variants.map((v) => ({ product_id: productId, size: v.size.trim(), stock: v.stock }));
    const { error } = await this.sb.client.from('product_variants').upsert(rows, { onConflict: 'product_id,size' });
    if (error) throw new BadRequestException(error.message);
    return this.get(productId, true);
  }

  async addImages(id: string, files: Express.Multer.File[]) {
    const product = await this.get(id, true);
    const urls: string[] = [];
    for (const f of files) {
      const ext = f.mimetype.split('/')[1].replace('jpeg', 'jpg');
      const path = `${id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await this.sb.client.storage.from(BUCKET).upload(path, f.buffer, { contentType: f.mimetype });
      if (error) throw new BadRequestException(`Upload failed: ${error.message}`);
      urls.push(this.sb.client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
    }
    const { error } = await this.sb.client
      .from('products')
      .update({ images: [...(product.images || []), ...urls] })
      .eq('id', id);
    if (error) throw new BadRequestException(error.message);
    return this.get(id, true);
  }

  // Sizes are deleted with the product; order_items.variant_id becomes null, so order history is untouched.
  // Photos stay in storage because past orders still show them.
  async remove(id: string) {
    await this.get(id, true);
    const { error } = await this.sb.client.from('products').delete().eq('id', id);
    if (error) throw new BadRequestException(error.message);
    return { deleted: true };
  }

  async removeImage(id: string, url: string) {
    const product = await this.get(id, true);
    const marker = `/${BUCKET}/`;
    const idx = url.indexOf(marker);
    if (idx >= 0) await this.sb.client.storage.from(BUCKET).remove([url.slice(idx + marker.length)]);
    const { error } = await this.sb.client
      .from('products')
      .update({ images: (product.images || []).filter((u: string) => u !== url) })
      .eq('id', id);
    if (error) throw new BadRequestException(error.message);
    return this.get(id, true);
  }
}
