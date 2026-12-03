import crypto from "crypto";
import { cookies } from "next/headers";
import { safeEqual } from "./security";

/**
 * Admin sessions: the cookie holds "v1.<expiresAtMs>.<hmac>", signed with a key
 * derived from ADMIN_PASSCODE. It cannot be forged without the passcode, and
 * rotating the passcode invalidates every existing session.
 *
 * Server-only: import from server components, route handlers and server actions.
 */

export const ADMIN_COOKIE = "admin_session";
export const ADMIN_SESSION_SECONDS = 60 * 60 * 12; // 12 hours

/** The passcode as configured, with stray quotes/whitespace removed (matches how input is cleaned). */
export function configuredPasscode(): string | null {
  const raw = process.env.ADMIN_PASSCODE;
  if (!raw) return null;
  const clean = raw.replace(/['"]/g, "").trim();
  return clean.length > 0 ? clean : null;
}

function signingKey(passcode: string) {
  return crypto.createHash("sha256").update(`wear-whatever:admin-session:${passcode}`).digest();
}

function sign(payload: string, passcode: string) {
  return crypto.createHmac("sha256", signingKey(passcode)).update(payload).digest("hex");
}

export function createAdminToken(passcode: string, now = Date.now()) {
  const payload = `v1.${now + ADMIN_SESSION_SECONDS * 1000}`;
  return `${payload}.${sign(payload, passcode)}`;
}

export function isValidAdminToken(token: string | undefined, now = Date.now()) {
  const passcode = configuredPasscode();
  if (!passcode || !token) return false;

  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;

  const expiresAt = Number(parts[1]);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;

  return safeEqual(parts[2], sign(`${parts[0]}.${parts[1]}`, passcode));
}

export async function isAdmin() {
  const cookieStore = await cookies();
  return isValidAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);
}

/** Call first in every admin-only server action / route. Throws if the caller is not an admin. */
export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("UNAUTHORIZED");
}
