import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function POST(req: Request) {
  try {
    const { code, cartTotal } = await req.json();
    // Same normalisation as checkout: trim + uppercase, bounded length
    if (typeof code !== "string" || !code.trim() || code.length > 64) {
      return NextResponse.json({ success: false, error: "Invalid promo code." });
    }

    const coupon = await prisma.coupon.findUnique({
      where: { code: code.trim().toUpperCase() },
    });

    if (!coupon) {
      return NextResponse.json({ success: false, error: "Invalid promo code." });
    }

    if (!coupon.isActive) {
      return NextResponse.json({ success: false, error: "This promo code has expired." });
    }

    if (Number(cartTotal) < coupon.minCartValue) {
      return NextResponse.json({ success: false, error: `Minimum order value for this code is ₹${coupon.minCartValue}.` });
    }

    return NextResponse.json({
      success: true,
      coupon: {
        code: coupon.code,
        type: coupon.discountType,
        value: coupon.discountValue,
        // Lets the cart drop the discount (and say why) if items are removed below the minimum
        minCartValue: coupon.minCartValue,
      }
    });

  } catch {
    return NextResponse.json({ success: false, error: "Server error validating coupon." }, { status: 500 });
  }
}
