import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { MailService } from '../mail/mail.service';
import { AuthUser } from '../auth/auth.guard';
import { isHyderabadPincode } from '../common/delivery-area';
import { CreateOrderDto, ORDER_FLOW } from './dto';

const SELECT = '*, items:order_items(*), history:order_status_history(status, created_at)';

@Injectable()
export class OrdersService {
  constructor(private readonly sb: SupabaseService, private readonly mail: MailService) {}

  async create(user: AuthUser, dto: CreateOrderDto) {
    if (!isHyderabadPincode(dto.pincode)) {
      throw new BadRequestException('Sorry, we currently deliver only within Hyderabad.');
    }

    // Merge duplicate variants so stock is checked on the real total.
    const merged = new Map<string, number>();
    for (const i of dto.items) merged.set(i.variantId, (merged.get(i.variantId) || 0) + i.quantity);
    const items = [...merged].map(([variantId, quantity]) => ({ variantId, quantity }));

    const { data: orderId, error } = await this.sb.client.rpc('place_order', {
      p_user: user.id,
      p_name: dto.fullName.trim(),
      p_email: user.email,
      p_phone: dto.phone,
      p_address: dto.addressLine.trim(),
      p_landmark: dto.landmark?.trim() || null,
      p_pincode: dto.pincode,
      p_items: items,
    });
    if (error) {
      if (error.message.includes('OUT_OF_STOCK')) {
        const [, name, size] = error.message.split(':');
        throw new BadRequestException(`Sorry, "${name}" (${size}) doesn't have enough stock.`);
      }
      if (error.message.includes('ITEM_UNAVAILABLE')) {
        throw new BadRequestException('An item in your cart is no longer available.');
      }
      throw new BadRequestException(error.message);
    }

    const order = await this.fetchOne(orderId as string);
    // Fire-and-forget; MailService never throws.
    void this.mail.notifyAdminNewOrder(order);
    void this.mail.sendOrderConfirmation(order);
    return order;
  }

  private async fetchOne(id: string, userId?: string) {
    let q = this.sb.client.from('orders').select(SELECT).eq('id', id);
    if (userId) q = q.eq('user_id', userId);
    const { data, error } = await q.maybeSingle();
    if (error) throw new BadRequestException(error.message);
    if (!data) throw new NotFoundException('Order not found');
    data.history?.sort((a: any, b: any) => a.created_at.localeCompare(b.created_at));
    return data;
  }

  getForUser(id: string, userId: string) {
    return this.fetchOne(id, userId);
  }

  async listForUser(userId: string) {
    const { data, error } = await this.sb.client
      .from('orders').select(SELECT).eq('user_id', userId).order('created_at', { ascending: false });
    if (error) throw new BadRequestException(error.message);
    return data;
  }

  async listAll(status?: string) {
    let q = this.sb.client.from('orders').select(SELECT).order('created_at', { ascending: false });
    if (status) q = q.eq('status', status);
    const { data, error } = await q;
    if (error) throw new BadRequestException(error.message);
    return data;
  }

  // A customer may cancel only until the order is picked up.
  async cancelByCustomer(id: string, userId: string) {
    const order = await this.fetchOne(id, userId);
    if (order.status === 'cancelled') return order;
    if (order.status !== 'placed' && order.status !== 'packed') {
      throw new BadRequestException("This order is already on its way, so it can't be cancelled here. Please contact us.");
    }
    return this.updateStatus(id, 'cancelled', userId);
  }

  async updateStatus(id: string, next: string, adminId: string) {
    const order = await this.fetchOne(id);
    if (order.status === next) return order;
    if (order.status === 'delivered' || order.status === 'cancelled') {
      throw new BadRequestException(`Order is already ${order.status} and can't be changed.`);
    }
    if (next !== 'cancelled') {
      const cur = ORDER_FLOW.indexOf(order.status);
      const nxt = ORDER_FLOW.indexOf(next as any);
      if (nxt < cur) throw new BadRequestException("An order can't move backwards.");
    }

    const { error } = await this.sb.client
      .from('orders').update({ status: next, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw new BadRequestException(error.message);
    await this.sb.client.from('order_status_history').insert({ order_id: id, status: next, changed_by: adminId });
    if (next === 'cancelled') await this.sb.client.rpc('restore_stock', { p_order: id });

    const updated = await this.fetchOne(id);
    void this.mail.sendStatusUpdate(updated);
    return updated;
  }
}
