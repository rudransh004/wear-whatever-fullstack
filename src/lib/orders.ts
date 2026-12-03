/**
 * Order status lifecycle (Order.status is a plain string column).
 *
 *   Pending ──payment ok──▶ PAID ──admin──▶ Shipped ──admin──▶ Delivered
 *      └──────payment failed──▶ FAILED
 *
 * "Processing" is the legacy value: older orders were created as "Processing" before payment
 * and some of them were fulfilled, so it is treated as both "awaiting payment" (a late payment
 * callback may still mark it PAID) and "ready to ship" in admin. New orders start as "Pending".
 */
export const ORDER_STATUS = {
  PENDING: "Pending",
  LEGACY_PROCESSING: "Processing",
  PAID: "PAID",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  FAILED: "FAILED",
} as const;

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

/** Statuses a payment callback is allowed to move to PAID / FAILED. */
export const AWAITING_PAYMENT: string[] = [ORDER_STATUS.PENDING, ORDER_STATUS.LEGACY_PROCESSING];

/** Statuses that count as money received. */
export const REVENUE_STATUSES: string[] = [ORDER_STATUS.PAID, ORDER_STATUS.SHIPPED, ORDER_STATUS.DELIVERED];

/** Admin fulfilment: the one allowed next step from each status (none = no action). */
const NEXT_FULFILMENT: Record<string, OrderStatus | undefined> = {
  [ORDER_STATUS.PAID]: ORDER_STATUS.SHIPPED,
  [ORDER_STATUS.LEGACY_PROCESSING]: ORDER_STATUS.SHIPPED,
  [ORDER_STATUS.SHIPPED]: ORDER_STATUS.DELIVERED,
};

export function nextFulfilmentStatus(status: string): OrderStatus | undefined {
  return NEXT_FULFILMENT[status];
}

/** Statuses an admin needs to act on (ship). */
export const NEEDS_SHIPPING: string[] = [ORDER_STATUS.PAID, ORDER_STATUS.LEGACY_PROCESSING];
