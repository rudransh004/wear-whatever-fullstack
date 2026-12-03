import { ORDER_STATUS } from "../lib/orders";

const STYLES: Record<string, string> = {
  [ORDER_STATUS.PENDING]: "border-ink-500/40 bg-ink-500/10 text-ink-500",
  [ORDER_STATUS.LEGACY_PROCESSING]: "border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-500",
  [ORDER_STATUS.PAID]: "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400",
  [ORDER_STATUS.SHIPPED]: "border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-400",
  [ORDER_STATUS.DELIVERED]: "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-500",
  [ORDER_STATUS.FAILED]: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400",
};

const LABELS: Record<string, string> = {
  [ORDER_STATUS.PENDING]: "Awaiting payment",
};

/** Colour-coded order status pill used in admin and account pages. */
export default function OrderStatusBadge({ status, className = "" }: { status: string; className?: string }) {
  const style = STYLES[status] ?? "border-foreground/20 bg-foreground/5 text-ink-500";
  return (
    <span className={`text-[9px] font-bold uppercase tracking-widest px-2 py-1 border ${style} ${className}`}>
      {LABELS[status] ?? status}
    </span>
  );
}
