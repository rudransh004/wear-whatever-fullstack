import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { createClient } from "../../../utils/supabase/server";
import crypto from "crypto";
import { applicationUrl, jsonError } from "../../../lib/security";
import { ORDER_STATUS } from "../../../lib/orders";
import { ensureDbUser } from "../../../lib/users";
import { computeTotals, MAX_ITEM_QUANTITY } from "../../../lib/pricing";

const SIZES = ["S", "M", "L", "XL", "XXL"];

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return jsonError("Authentication is required to checkout.", 401);
    const { customer, items, couponCode } = await req.json();
    if (!customer || !Array.isArray(items) || items.length === 0 || items.length > 50 || typeof customer.name !== "string" || typeof customer.address !== "string" || customer.name.trim().length < 2 || customer.name.length > 100 || customer.address.trim().length < 10 || customer.address.length > 1000) return jsonError("Invalid checkout request.", 400);

    // The browser supplies IDs, sizes and integer quantities only; DB product data is the price authority.
    const quantities = new Map<string, number>(); // per product (limit applies across sizes)
    const lines = new Map<string, { productId: string; size: string | null; quantity: number }>(); // per product+size
    for (const item of items) {
      if (typeof item?.id !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_ITEM_QUANTITY) return jsonError("Invalid cart item.", 400);
      const size = item.size === undefined || item.size === null || item.size === "" ? null : item.size;
      if (size !== null && !SIZES.includes(size)) return jsonError("Invalid size selected.", 400);
      quantities.set(item.id, (quantities.get(item.id) ?? 0) + item.quantity);
      const lineKey = `${item.id}|${size ?? ""}`;
      const line = lines.get(lineKey) ?? { productId: item.id, size, quantity: 0 };
      line.quantity += item.quantity;
      lines.set(lineKey, line);
    }
    if ([...quantities.values()].some(q => q > MAX_ITEM_QUANTITY)) return jsonError(`You can order at most ${MAX_ITEM_QUANTITY} of one design (all sizes combined).`, 400);
    const products = await prisma.product.findMany({ where: { id: { in: [...quantities.keys()] } } });
    if (products.length !== quantities.size) return jsonError("One or more products no longer exist.", 400);
    const productById = new Map(products.map(product => [product.id, product]));
    const rawSubtotal = products.reduce((sum, product) => sum + product.price * (quantities.get(product.id) ?? 0), 0);

    // Coupon terms come from the DB; the math is shared with the cart UI (lib/pricing.ts) and
    // rounded to whole rupees (percentage coupons used to produce e.g. 149.85, rejected by Int columns).
    let couponTerms = null;
    if (typeof couponCode === "string" && couponCode.length <= 64) {
      const coupon = await prisma.coupon.findUnique({ where: { code: couponCode.trim().toUpperCase() } });
      if (coupon?.isActive) couponTerms = { code: coupon.code, type: coupon.discountType, value: coupon.discountValue, minCartValue: coupon.minCartValue };
    }
    const { subtotal, deliveryFee, discount, total, couponApplies } = computeTotals(rawSubtotal, couponTerms);
    const normalizedCoupon = couponApplies && couponTerms ? couponTerms.code : null;
    if (total <= 0) return jsonError("This order requires manual review.", 400);

    // Check configuration before creating anything, so a misconfigured server leaves no orphan orders.
    const key = process.env.PAYU_MERCHANT_KEY;
    const salt = process.env.PAYU_MERCHANT_SALT;
    if (!key || !salt) throw new Error("PayU is not configured");

    // Order.userId has a foreign key to User: make sure the row exists (see lib/users.ts).
    await ensureDbUser(user);

    const order = await prisma.order.create({ data: {
      status: ORDER_STATUS.PENDING,
      customerName: customer.name.trim(), customerEmail: user.email ?? "", address: customer.address.trim(), userId: user.id,
      subtotal, deliveryFee, discount, totalAmount: total, couponCode: normalizedCoupon,
      // One line per product+size. OrderItem has no size column yet, so the size is recorded in the
      // item name snapshot (e.g. "Super Cars Collection (Size M)") and shows up in admin + account.
      items: { create: [...lines.values()].map(({ productId, size, quantity }) => { const product = productById.get(productId)!; return { productId, name: size ? `${product.name} (Size ${size})` : product.name, price: product.price, quantity }; }) },
    } });
    const amount = total.toFixed(2), productinfo = "WearWhatever_Order", firstname = customer.name.trim().split(/\s+/)[0], email = user.email ?? "";
    const phone = typeof customer.phone === "string" && /^\d{10}$/.test(customer.phone) ? customer.phone : "9999999999";
    const hash = crypto.createHash("sha512").update(`${key}|${order.id}|${amount}|${productinfo}|${firstname}|${email}|||||||||||${salt}`).digest("hex");
    const baseUrl = applicationUrl();
    const payuUrl = process.env.PAYU_ENVIRONMENT === "PROD" ? "https://secure.payu.in/_payment" : "https://test.payu.in/_payment";
    return NextResponse.json({ success: true, payuUrl, paymentData: { key, txnid: order.id, amount, productinfo, firstname, email, phone, surl: `${baseUrl}/api/payu/success`, furl: `${baseUrl}/api/payu/failure`, hash } });
  } catch (error) {
    console.error("Checkout failed", error);
    return jsonError("Unable to initialize payment.", 500);
  }
}
