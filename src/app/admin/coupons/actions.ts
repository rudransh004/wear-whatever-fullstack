"use server";

import { prisma } from "../../../lib/prisma";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../../../lib/admin-auth";

export async function createCoupon(formData: FormData): Promise<void> {
  await requireAdmin();
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const discountType = String(formData.get("discountType") ?? "");
  // Coupon money/percent columns are Int: accept whole numbers only (12.5 used to fail silently)
  const discountValue = Number(formData.get("discountValue"));
  const minCartRaw = formData.get("minCartValue");
  const minCartValue = minCartRaw === null || minCartRaw === "" ? 0 : Number(minCartRaw);

  const valid =
    /^[A-Z0-9_-]{1,32}$/.test(code) &&
    (discountType === "PERCENTAGE" || discountType === "FLAT") &&
    Number.isInteger(discountValue) && discountValue >= 1 &&
    (discountType !== "PERCENTAGE" || discountValue <= 100) &&
    Number.isInteger(minCartValue) && minCartValue >= 0;

  if (!valid) {
    console.error("Promo Engine: Invalid data provided.");
    return;
  }

  try {
    await prisma.coupon.create({
      data: {
        code,
        discountType,
        discountValue,
        minCartValue,
      }
    });
    
    // Seamlessly refreshes the page to show the new coupon
    revalidatePath("/admin/coupons");
  } catch (error: any) {
    console.error("Promo Engine: Failed to create coupon. Code may already exist.");
  }
}

export async function deleteCoupon(id: string): Promise<void> {
  await requireAdmin();
  try {
    await prisma.coupon.delete({ where: { id } });
    revalidatePath("/admin/coupons");
  } catch (error) {
    console.error("Promo Engine: Failed to delete coupon.");
  }
}

export async function toggleCouponStatus(id: string, currentStatus: boolean): Promise<void> {
  await requireAdmin();
  try {
    await prisma.coupon.update({
      where: { id },
      data: { isActive: !currentStatus }
    });
    revalidatePath("/admin/coupons");
  } catch (error) {
    console.error("Promo Engine: Failed to toggle coupon status.");
  }
}