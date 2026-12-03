"use server";

import { prisma } from "../../../lib/prisma";
import { createClient } from "../../../utils/supabase/server";
import { revalidatePath } from "next/cache";
import { ensureDbUser } from "../../../lib/users";
import { ORDER_STATUS, REVENUE_STATUSES } from "../../../lib/orders";

const MAX_COMMENT_LENGTH = 1000;

export async function submitReview(productId: string, rating: number, comment: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Authentication required." };
  if (typeof productId !== "string" || !productId) return { success: false, error: "Invalid product." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { success: false, error: "Invalid rating." };
  const text = typeof comment === "string" ? comment.trim() : "";
  if (!text) return { success: false, error: "Please write a short review." };
  if (text.length > MAX_COMMENT_LENGTH) return { success: false, error: `Reviews are limited to ${MAX_COMMENT_LENGTH} characters.` };

  try {
    // SECURITY CHECK 1: Did this user actually buy (and pay for) this exact product?
    // Unpaid ("Pending") and failed orders don't count; legacy "Processing" orders do.
    const hasPurchased = await prisma.orderItem.findFirst({
      where: {
        productId: productId,
        order: {
          userId: user.id,
          status: { in: [...REVENUE_STATUSES, ORDER_STATUS.LEGACY_PROCESSING] },
        }
      }
    });

    if (!hasPurchased) {
      return { success: false, error: "Access Denied: You can only review products you have purchased." };
    }

    await ensureDbUser(user);

    // SECURITY CHECK 2 & INSERT: Prisma will block duplicates because of the @@unique constraint we added
    await prisma.review.create({
      data: {
        rating,
        comment: text,
        productId,
        userId: user.id
      }
    });

    // Instantly refresh the product page to show the new review
    revalidatePath(`/product/${productId}`);
    return { success: true };

  } catch (error: unknown) {
    if (typeof error === "object" && error && (error as { code?: string }).code === 'P2002') {
      return { success: false, error: "You have already submitted a review for this asset." };
    }
    return { success: false, error: "System failure. Could not process review." };
  }
}
