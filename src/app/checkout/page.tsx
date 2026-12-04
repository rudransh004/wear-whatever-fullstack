"use client";

import { useCart } from "../../lib/store";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { computeTotals } from "../../lib/pricing";

export default function CheckoutPage() {
  const { items, appliedCoupon } = useCart();
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // PayU's failure callback sends customers back here with ?error=payment_failed
  const returnedFromFailedPayment = useSearchParams().get("error") === "payment_failed";

  // Same math as the cart drawer and the checkout API (lib/pricing.ts)
  const { subtotal, deliveryFee, discount: discountAmount, total: finalTotal, couponApplies } = computeTotals(
    items.reduce((acc, item) => acc + item.price * item.quantity, 0),
    appliedCoupon
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (items.length === 0) return;
    
    setLoading(true);
    setSubmitError(null);

    const formData = new FormData(e.currentTarget);
    const orderData = {
      customer: {
        name: formData.get("name"),
        email: formData.get("email"),
        phone: formData.get("phone"), 
        address: formData.get("address"),
      },
      items: items,
      couponCode: appliedCoupon?.code || null 
    };

    try {
      // 1. Call our secure backend to create order and generate PayU Hash
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderData),
      });

      const data = await response.json();

      if (response.ok && data.success && data.paymentData) {
        
        // 2. PayU Integration: Auto-Submit Form Approach
        // We dynamically build a form, append the secure hash data, and submit it.
        const form = document.createElement("form");
        form.setAttribute("method", "POST");
        form.setAttribute("action", data.payuUrl); // The secure PayU endpoint

        // Dynamically add all the required parameters as hidden inputs
        for (const key in data.paymentData) {
          if (data.paymentData.hasOwnProperty(key)) {
            const hiddenField = document.createElement("input");
            hiddenField.setAttribute("type", "hidden");
            hiddenField.setAttribute("name", key);
            hiddenField.setAttribute("value", data.paymentData[key]);
            form.appendChild(hiddenField);
          }
        }

        // 3. Attach to body and execute the redirect.
        // The cart is NOT cleared here: if the customer cancels or the payment fails they come back
        // with their cart and coupon intact. It is cleared on /order-success once payment is verified.
        document.body.appendChild(form);
        form.submit();

      } else {
        throw new Error(data.error || "Failed to generate payment session");
      }
    } catch (error) {
      console.error("Checkout failed", error);
      // Show the server's reason (e.g. quantity limit, product removed) instead of a generic alert
      setSubmitError(error instanceof Error && error.message ? error.message : "Payment Gateway Error. Please try again.");
      setLoading(false); // Only reset loading if it fails, otherwise let it redirect
    }
  };

  return (
    <main className="min-h-screen bg-void pt-32 pb-20 px-6">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16">
        
        {/* Shipping Form */}
        <div className="space-y-8">
          <h1 className="text-4xl font-black uppercase italic text-foreground tracking-tighter">
            Shipping <span className="text-ink-700">Information</span>
          </h1>
          
          {returnedFromFailedPayment && !submitError && (
            <div role="alert" className="border border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400 p-4 font-mono text-xs leading-relaxed">
              Your payment didn&apos;t go through and no money was taken. Your bag is saved, so you can try again.
            </div>
          )}
          {submitError && (
            <div role="alert" className="border border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400 p-4 font-mono text-xs leading-relaxed">
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <input name="name" required placeholder="FULL NAME" className="w-full bg-ink-950 border border-foreground/10 p-4 text-foreground font-mono focus:border-accent-ink outline-none transition-all uppercase" />
            <input name="email" type="email" required placeholder="EMAIL ADDRESS" className="w-full bg-ink-950 border border-foreground/10 p-4 text-foreground font-mono focus:border-accent-ink outline-none transition-all uppercase" />
            <input name="phone" type="tel" required minLength={10} maxLength={10} placeholder="PHONE NUMBER (10 DIGITS)" className="w-full bg-ink-950 border border-foreground/10 p-4 text-foreground font-mono focus:border-accent-ink outline-none transition-all uppercase" />
            <textarea name="address" required placeholder="COMPLETE SHIPPING ADDRESS" className="w-full bg-ink-950 border border-foreground/10 p-4 text-foreground font-mono focus:border-accent-ink outline-none transition-all h-32 uppercase" />
            
            <button type="submit" disabled={loading || items.length === 0} className="w-full bg-accent text-black py-5 font-black uppercase tracking-widest hover:bg-foreground hover:text-void transition-all disabled:opacity-50 mt-4">
              {loading ? "INITIALIZING SECURE GATEWAY..." : `PAY SECURELY ₹${finalTotal}`}
            </button>
          </form>
        </div>

        {/* Order Summary */}
        <div className="bg-ink-950 border border-foreground/5 p-8 h-fit lg:sticky lg:top-32">
          <h2 className="text-xl font-bold text-foreground mb-8 uppercase tracking-widest border-b border-foreground/10 pb-4">
            Bag Summary
          </h2>
          
          <div className="space-y-6 mb-8 max-h-[400px] overflow-y-auto pr-2">
            {items.map((item) => (
              <div key={item.cartItemId || item.id} className="flex justify-between items-center">
                <div className="flex gap-4 items-center">
                  <div className="relative h-16 w-12 bg-ink-900 border border-foreground/5 overflow-hidden">
                    <Image src={item.image || "/blank-image.png"} alt={item.name} fill className="object-cover" />
                  </div>
                  <div>
                    <p className="text-foreground text-xs font-bold uppercase leading-tight max-w-[150px] truncate">{item.name}</p>
                    <p className="text-ink-500 font-mono text-[10px] mt-1">SIZE: {item.size || 'M'} | QTY: {item.quantity}</p>
                  </div>
                </div>
                <span className="text-foreground font-mono text-sm">₹{item.price * item.quantity}</span>
              </div>
            ))}
          </div>

          <div className="space-y-3 font-mono text-xs border-t border-foreground/10 pt-6">
            <div className="flex justify-between text-ink-400">
              <span>Subtotal (GST Included)</span>
              <span>₹{subtotal}</span>
            </div>
            <div className="flex justify-between text-ink-400">
              <span>Delivery Fee</span>
              <span>{deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}</span>
            </div>
            {appliedCoupon && couponApplies && (
              <div className="flex justify-between text-green-600 dark:text-green-500">
                <span>Discount ({appliedCoupon.code})</span>
                <span>-₹{discountAmount}</span>
              </div>
            )}
            {appliedCoupon && !couponApplies && (
              <p className="text-orange-600 dark:text-orange-400 text-[10px] uppercase">
                {appliedCoupon.code} needs a subtotal of ₹{appliedCoupon.minCartValue}; it won&apos;t be applied.
              </p>
            )}
          </div>

          <div className="flex justify-between items-end border-t border-foreground/10 pt-6 mt-4">
            <span className="text-ink-500 font-mono uppercase text-[10px] tracking-widest">Final Total</span>
            <span className="text-4xl font-mono text-foreground tracking-tighter">₹{finalTotal}</span>
          </div>
        </div>

      </div>
    </main>
  );
}