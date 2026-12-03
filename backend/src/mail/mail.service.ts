import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export const STATUS_LABEL: Record<string, string> = {
  placed: 'Order placed',
  packed: 'Packed',
  picked_up: 'Picked up by delivery partner',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

@Injectable()
export class MailService {
  private readonly log = new Logger(MailService.name);
  private readonly transporter?: nodemailer.Transporter;
  private readonly from: string;
  private readonly frontend: string;
  private readonly adminEmails: string[];

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    if (host) {
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(config.get('SMTP_PORT') || 587),
        secure: Number(config.get('SMTP_PORT')) === 465,
        auth: { user: config.get('SMTP_USER'), pass: config.get('SMTP_PASS') },
      });
    } else {
      this.log.warn('SMTP_HOST not set – emails will only be logged to the console.');
    }
    this.from = config.get('MAIL_FROM') || 'Store <no-reply@example.com>';
    this.frontend = config.get('FRONTEND_URL') || 'http://localhost:3000';
    this.adminEmails = (config.get<string>('ADMIN_EMAIL') || '').split(',').map((s) => s.trim()).filter(Boolean);
  }

  /** Never throws – a mail failure must not break an order. */
  private async send(to: string | string[], subject: string, html: string) {
    try {
      if (!this.transporter) {
        this.log.log(`[DEV EMAIL] to=${to} subject="${subject}"`);
        return;
      }
      await this.transporter.sendMail({ from: this.from, to, subject, html });
    } catch (e) {
      this.log.error(`Failed to send "${subject}" to ${to}: ${(e as Error).message}`);
    }
  }

  private itemsTable(order: any) {
    const rows = (order.items || [])
      .map(
        (i: any) =>
          `<tr><td>${esc(i.product_name)} (${esc(i.size)})</td><td align="center">${i.quantity}</td><td align="right">₹${(i.price * i.quantity).toFixed(2)}</td></tr>`,
      )
      .join('');
    return `<table cellpadding="6" style="border-collapse:collapse;width:100%;border:1px solid #ddd">
      <tr style="background:#f5f5f5"><th align="left">Item</th><th>Qty</th><th align="right">Amount</th></tr>${rows}
      <tr><td colspan="2"><b>Total (Cash on Delivery)</b></td><td align="right"><b>₹${Number(order.total).toFixed(2)}</b></td></tr></table>`;
  }

  /** To the shop owner when a customer places an order. */
  async notifyAdminNewOrder(order: any) {
    if (!this.adminEmails.length) return;
    await this.send(
      this.adminEmails,
      `🛍️ New order #${order.order_number} – ₹${Number(order.total).toFixed(0)} (COD)`,
      `<h2>New order #${order.order_number}</h2>
       <p><b>${esc(order.customer_name)}</b> · ${esc(order.phone)}<br>
       ${esc(order.address_line)}${order.landmark ? ', ' + esc(order.landmark) : ''}, ${esc(order.city)} – ${esc(order.pincode)}</p>
       ${this.itemsTable(order)}
       <p><a href="${this.frontend}/admin/orders">Open admin panel to update this order →</a></p>`,
    );
  }

  /** Order confirmation to the customer. */
  async sendOrderConfirmation(order: any) {
    await this.send(
      order.customer_email,
      `Order #${order.order_number} confirmed`,
      `<h2>Thanks for your order, ${esc(order.customer_name)}!</h2>
       <p>We've received your order and will deliver it to ${esc(order.address_line)}, ${esc(order.city)} – ${esc(order.pincode)}. Pay cash when it arrives.</p>
       ${this.itemsTable(order)}
       <p><a href="${this.frontend}/orders">Track your order →</a></p>`,
    );
  }

  /** To the customer whenever the admin changes the status. */
  async sendStatusUpdate(order: any) {
    const label = STATUS_LABEL[order.status] || order.status;
    await this.send(
      order.customer_email,
      `Order #${order.order_number}: ${label}`,
      `<h2>Your order #${order.order_number} is now: ${esc(label)}</h2>
       <p>Hi ${esc(order.customer_name)}, here's the latest on your order.</p>
       ${this.itemsTable(order)}
       <p><a href="${this.frontend}/orders">Track your order →</a></p>`,
    );
  }
}
