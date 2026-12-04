"use client";

import { updateOrderStatus } from "../lib/actions";
import { nextFulfilmentStatus, ORDER_STATUS } from "../lib/orders";
import { useState } from "react";

export default function StatusUpdateButton({ orderId, currentStatus }: { orderId: string, currentStatus: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextStatus = nextFulfilmentStatus(currentStatus);

  // No fulfilment action for unpaid, failed or delivered orders
  if (!nextStatus) {
    const label =
      currentStatus === ORDER_STATUS.PENDING ? "Awaiting payment" :
      currentStatus === ORDER_STATUS.FAILED ? "Payment failed" :
      currentStatus === ORDER_STATUS.DELIVERED ? "Completed" : "—";
    return <span className="text-[10px] font-mono uppercase text-ink-500">{label}</span>;
  }

  const handleUpdate = async () => {
    setLoading(true);
    setError(null);
    try {
      await updateOrderStatus(orderId, nextStatus);
    } catch {
      setError("Update failed. Refresh and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <span className="inline-flex flex-col gap-1">
      <button
        onClick={handleUpdate}
        disabled={loading}
        className="text-[10px] font-black uppercase border border-purple-500/50 px-2 py-1 text-purple-700 dark:text-purple-400 hover:bg-purple-500 hover:text-white transition-all disabled:opacity-50"
      >
        {loading ? "..." : `MARK AS ${nextStatus.toUpperCase()}`}
      </button>
      {error && <span className="text-[10px] text-red-600 dark:text-red-400">{error}</span>}
    </span>
  );
}
