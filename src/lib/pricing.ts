/**
 * Single source of truth for order totals. Used by the cart drawer, the checkout page and the
 * checkout API, so the total a customer sees is exactly what PayU is asked to charge.
 * All amounts are whole rupees (Order money columns are Int).
 */

export const FREE_DELIVERY_THRESHOLD = 1499; // subtotal below this pays delivery
export const DELIVERY_FEE = 50;
export const MAX_ITEM_QUANTITY = 10; // per product, across all sizes (enforced by the API too)

export type CouponTerms = {
  code: string;
  type: string; // "PERCENTAGE" | "FLAT"
  value: number;
  minCartValue?: number;
};

export type Totals = {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  /** false when a coupon is set but the cart is below its minimum (discount is 0 then) */
  couponApplies: boolean;
};

export function computeTotals(subtotalRaw: number, coupon: CouponTerms | null | undefined): Totals {
  const subtotal = Math.round(Math.max(0, subtotalRaw));
  const deliveryFee = subtotal > 0 && subtotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0;

  let discount = 0;
  let couponApplies = false;
  if (coupon && subtotal >= (coupon.minCartValue ?? 0)) {
    const raw =
      coupon.type === "PERCENTAGE" ? (subtotal * coupon.value) / 100 :
      coupon.type === "FLAT" ? coupon.value : 0;
    discount = Math.round(Math.min(subtotal, Math.max(0, raw)));
    couponApplies = true;
  }

  const total = Math.max(0, subtotal + deliveryFee - discount);
  return { subtotal, deliveryFee, discount, total, couponApplies };
}
