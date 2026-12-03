export interface Variant { id: string; size: string; stock: number }
export interface Product {
  id: string; name: string; description: string | null; price: number;
  category: string | null; discount_percent?: number; images: string[]; is_active: boolean; created_at?: string; variants: Variant[];
}
export interface OrderItem {
  id: string; product_name: string; size: string; price: number; quantity: number; image: string | null;
}
export type OrderStatus = 'placed' | 'packed' | 'picked_up' | 'out_for_delivery' | 'delivered' | 'cancelled';
export interface Order {
  id: string; order_number: number; customer_name: string; customer_email: string; phone: string;
  address_line: string; landmark: string | null; pincode: string; city: string;
  status: OrderStatus; total: number; created_at: string;
  items: OrderItem[]; history: { status: OrderStatus; created_at: string }[];
}

export const FLOW: OrderStatus[] = ['placed', 'packed', 'picked_up', 'out_for_delivery', 'delivered'];
export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'Order placed', packed: 'Packed', picked_up: 'Picked up',
  out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled',
};
// Price after discount, in whole rupees (the database uses the same rounding).
export const salePrice = (price: number, discount = 0) => (discount > 0 ? Math.round((Number(price) * (100 - discount)) / 100) : Number(price));
export const inr = (n: number) => `₹${Number(n).toLocaleString('en-IN')}`;
