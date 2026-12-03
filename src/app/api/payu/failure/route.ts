import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { applicationUrl } from "../../../../lib/security";
import { verifyPayuResponse } from "../../../../lib/payu";
import { AWAITING_PAYMENT, ORDER_STATUS } from "../../../../lib/orders";

export async function POST(req: Request) {
  // Canonical site URL (never derived from Host / X-Forwarded-* headers, which callers control)
  const baseUrl = applicationUrl();
  try {
    const payu = verifyPayuResponse(await req.formData());

    // Only an authentic PayU callback may change an order, and only one still awaiting payment:
    // a forged or replayed post can't turn a PAID / shipped order into FAILED.
    if (payu) {
      const order = await prisma.order.findUnique({ where: { id: payu.txnid }, select: { totalAmount: true } });
      if (order && Number(payu.amount) === order.totalAmount) {
        const { count } = await prisma.order.updateMany({
          where: { id: payu.txnid, status: { in: AWAITING_PAYMENT } },
          data: { status: ORDER_STATUS.FAILED },
        });
        if (count) console.log(`PayU order ${payu.txnid} marked as FAILED.`);
      }
    } else {
      console.warn("PayU failure callback ignored: hash verification failed");
    }

    // Back to checkout (the cart is kept until a verified success), with a visible message
    return NextResponse.redirect(`${baseUrl}/checkout?error=payment_failed`, 303);
  } catch (error) {
    console.error("PayU failure callback error", error);
    return NextResponse.redirect(`${baseUrl}/checkout?error=payment_failed`, 303);
  }
}
