import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { applicationUrl } from "../../../../lib/security";
import { verifyPayuResponse } from "../../../../lib/payu";
import { AWAITING_PAYMENT, ORDER_STATUS } from "../../../../lib/orders";

export async function POST(req: Request) {
  const baseUrl = applicationUrl();
  try {
    const payu = verifyPayuResponse(await req.formData());
    if (!payu) return NextResponse.redirect(`${baseUrl}/order-success?error=tampering_detected`, 303);

    const order = await prisma.order.findUnique({ where: { id: payu.txnid }, select: { totalAmount: true } });
    if (!order || Number(payu.amount) !== order.totalAmount) return NextResponse.redirect(`${baseUrl}/order-success?error=amount_mismatch`, 303);

    if (payu.status !== "success") {
      // Authentic callback but not a completed payment (e.g. pending/failure posted to surl)
      return NextResponse.redirect(`${baseUrl}/order-success?error=payment_not_completed&orderId=${encodeURIComponent(payu.txnid)}`, 303);
    }

    // Only move orders that are still awaiting payment: replays can't reset Shipped/Delivered/FAILED orders.
    await prisma.order.updateMany({
      where: { id: payu.txnid, status: { in: AWAITING_PAYMENT } },
      data: { status: ORDER_STATUS.PAID },
    });
    return NextResponse.redirect(`${baseUrl}/order-success?orderId=${encodeURIComponent(payu.txnid)}`, 303);
  } catch (error) {
    console.error("PayU callback rejected", error);
    return NextResponse.redirect(`${baseUrl}/order-success?error=verification_failed`, 303);
  }
}
