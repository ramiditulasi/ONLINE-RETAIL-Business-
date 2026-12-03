import { inr, salePrice } from '@/lib/types';

// Shows the price; with a discount: sale price, original struck through, and the percentage off.
export default function Price({ price, discount = 0 }: { price: number; discount?: number }) {
  if (!discount) return <>{inr(price)}</>;
  return (
    <span className="pricebox">
      <b className="sale">{inr(salePrice(price, discount))}</b>
      <s className="was">{inr(price)}</s>
      <span className="off">-{discount}%</span>
    </span>
  );
}
