import { prisma } from "./prisma";

type AuthUser = {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
};

/**
 * Supabase Auth owns accounts; the Prisma `User` row mirrors it (Order, Wishlist and Review
 * reference User.id). Rows used to be created only at sign-up / OAuth callback, and failures were
 * swallowed, so some logged-in users had no row and every wishlist / review / checkout failed with
 * a foreign-key error. Call this before writing anything that references the user.
 *
 * Idempotent and cheap (one upsert, no update when the row exists). Never throws: a failure is
 * logged and the caller's own write will report the problem.
 */
export async function ensureDbUser(user: AuthUser): Promise<boolean> {
  if (!user?.id || !user.email) return false;
  const fullName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : undefined;
  try {
    await prisma.user.upsert({
      where: { id: user.id },
      update: {},
      create: { id: user.id, email: user.email, ...(fullName ? { name: fullName } : {}) },
    });
    return true;
  } catch (error) {
    // Most likely: another User row already holds this email under a different id
    // (e.g. the auth account was deleted and re-created). That needs a manual merge.
    console.error(`ensureDbUser failed for auth user ${user.id}`, error);
    return false;
  }
}
