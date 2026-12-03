"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "../../lib/store";
import { getOrderById } from "../../lib/actions";
import { ORDER_STATUS, REVENUE_STATUSES } from "../../lib/orders";

// Reasons the PayU callback can send (see api/payu/success)
const ERROR_COPY: Record<string, { title: string; body: string }> = {
  tampering_detected: {
    title: "Payment Not Verified",
    body: "We couldn't verify the response from the payment gateway, so this order was not confirmed. If money was deducted, contact support with your order reference.",
  },
  amount_mismatch: {
    title: "Payment Not Verified",
    body: "The paid amount didn't match your order, so it was not confirmed. If money was deducted, contact support with your order reference.",
  },
  payment_not_completed: {
    title: "Payment Not Completed",
    body: "The payment gateway reported that this payment wasn't completed. Your bag is saved, so you can try again.",
  },
  verification_failed: {
    title: "Payment Not Verified",
    body: "Something went wrong while confirming your payment. If money was deducted, contact support with your order reference.",
  },
};

type View = "checking" | "paid" | "pending" | "failed" | "unknown";

export default function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string; order_id?: string; id?: string; error?: string }>;
}) {
  // Unwrap the promise safely on the client side using React.use()
  const resolvedParams = use(searchParams);
  // Handle PayU/Cashfree ID variations safely
  const orderId = resolvedParams.orderId || resolvedParams.order_id || resolvedParams.id || null;
  const errorCode = resolvedParams.error ?? null;

  const { clearCart } = useCart();
  const [view, setView] = useState<View>(errorCode ? "failed" : "checking");

  // Look up the real status (only the logged-in owner can read it) instead of assuming success
  useEffect(() => {
    if (errorCode || !orderId) {
      if (!errorCode) setView("unknown");
      return;
    }
    let cancelled = false;
    getOrderById(orderId)
      .then((order) => {
        if (cancelled) return;
        if (!order) return setView("unknown");
        if (REVENUE_STATUSES.includes(order.status)) return setView("paid");
        if (order.status === ORDER_STATUS.FAILED) return setView("failed");
        setView("pending");
      })
      .catch(() => !cancelled && setView("unknown"));
    return () => {
      cancelled = true;
    };
  }, [orderId, errorCode]);

  // Side-effects only after a verified payment: empty the cart and remember the order for tracking
  useEffect(() => {
    if (view !== "paid" || !orderId) return;
    clearCart();
    const savedOrders = JSON.parse(localStorage.getItem("wear_whatever_recent_orders") || "[]");
    if (!savedOrders.includes(orderId)) {
      localStorage.setItem("wear_whatever_recent_orders", JSON.stringify([orderId, ...savedOrders].slice(0, 5)));
    }
  }, [view, orderId, clearCart]);

  const failure = errorCode ? ERROR_COPY[errorCode] ?? ERROR_COPY.verification_failed : null;
  const content =
    view === "paid" ? { title: "Payment Verified", body: "Your transaction was successful.", tone: "ok" } :
    view === "pending" ? { title: "Payment Processing", body: "We're still waiting for confirmation from the payment gateway. This usually takes a minute; you can track the order below.", tone: "wait" } :
    view === "failed" ? { title: failure?.title ?? "Payment Failed", body: failure?.body ?? "This payment didn't go through and no money was captured. Your bag is saved, so you can try again.", tone: "bad" } :
    view === "unknown" ? { title: "Order Received", body: "Log in to see this order's status, or track it with the reference below.", tone: "wait" } :
    { title: "Confirming Payment…", body: "One moment while we check your order.", tone: "wait" };

  const ring =
    content.tone === "ok" ? "bg-accent/10 border-accent-ink/50 text-accent-ink" :
    content.tone === "bad" ? "bg-red-500/10 border-red-500/40 text-red-600 dark:text-red-400" :
    "bg-foreground/5 border-foreground/20 text-ink-500";

  return (
    <div className="min-h-screen bg-void text-foreground flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-ink-900 border border-ink-800 p-8 rounded-lg shadow-2xl text-center">

        <div className="mb-8 flex justify-center">
          <div className={`h-24 w-24 rounded-full border flex items-center justify-center ${ring} ${view === "checking" ? "animate-pulse" : ""}`}>
            {content.tone === "ok" && (
              <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            )}
            {content.tone === "bad" && (
              <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 6l12 12M18 6L6 18" />
              </svg>
            )}
            {content.tone === "wait" && (
              <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                <circle cx="12" cy="12" r="9" strokeWidth={2.5} />
                <path strokeLinecap="round" strokeWidth={2.5} d="M12 7v5l3 2" />
              </svg>
            )}
          </div>
        </div>

        <h1 className={`text-3xl font-black mb-2 tracking-tighter uppercase italic ${content.tone === "bad" ? "text-red-600 dark:text-red-400" : "text-accent-ink"}`}>
          {content.title}
        </h1>
        <p className="text-ink-400 mb-6" role="status">{content.body}</p>

        {orderId && (
          <div className="bg-void p-4 rounded border border-ink-800 mb-8 text-left">
            <p className="text-sm text-ink-500 uppercase tracking-widest mb-1">Order Reference</p>
            <p className="text-lg font-mono text-foreground break-all select-all">{orderId}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {view === "failed" ? (
            <Link href="/checkout" className="w-full">
              <span className="block w-full bg-ink-950 text-foreground border border-ink-800 py-3 font-bold hover:bg-ink-800 transition-colors tracking-widest uppercase text-xs h-full rounded">
                Back to Checkout
              </span>
            </Link>
          ) : (
            <Link href="/orders" className="w-full">
              <span className="block w-full bg-ink-950 text-foreground border border-ink-800 py-3 font-bold hover:bg-ink-800 transition-colors tracking-widest uppercase text-xs h-full rounded">
                Track Order
              </span>
            </Link>
          )}
          <Link href="/#shop" className="w-full">
            <span className="block w-full bg-accent text-black font-bold py-3 px-4 rounded hover:bg-yellow-400 transition-colors tracking-widest uppercase text-xs h-full">
              Shop More
            </span>
          </Link>
        </div>

      </div>
    </div>
  );
}
