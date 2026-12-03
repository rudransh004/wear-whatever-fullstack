'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ADMIN_COOKIE, ADMIN_SESSION_SECONDS, configuredPasscode, createAdminToken } from '../../lib/admin-auth'
import { safeEqual } from '../../lib/security'
import { clientIp, takeRateLimit } from '../../lib/rate-limit'

const MAX_ATTEMPTS = 8
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000

export async function verifyAdminPasscode(formData: FormData) {
  // Brute-force protection: limited attempts per IP per 15 minutes
  // (process-local; see lib/rate-limit.ts note about multi-instance hosting)
  const limit = takeRateLimit(`admin-login:${await clientIp()}`, MAX_ATTEMPTS, ATTEMPT_WINDOW_MS, 2)
  if (!limit.allowed) {
    return { success: false, error: `Too many attempts. Try again in ${Math.ceil(limit.retryAfter / 60)} min.` }
  }

  try {
    const rawInput = formData.get('passcode')
    const passcode = configuredPasscode()

    if (!passcode) {
      console.error("CRITICAL CONFIG FAULT: 'ADMIN_PASSCODE' is unbound in cloud environment.")
      return { success: false, error: "Server Configuration Fault: Clearance Key Unbound" }
    }

    // Sanitize input the same way as the configured value: remove accidental quotes and whitespace
    const cleanInput = typeof rawInput === 'string' ? rawInput.replace(/['"]/g, '').trim() : ''

    if (safeEqual(cleanInput, passcode, 'utf8')) {
      const cookieStore = await cookies()

      // Signed, expiring session token (see lib/admin-auth.ts); not guessable or forgeable
      cookieStore.set(ADMIN_COOKIE, createAdminToken(passcode), {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: ADMIN_SESSION_SECONDS
      })

      return { success: true }
    }

    return { success: false, error: "Access Denied: Invalid Clearance Code" }
  } catch (err: unknown) {
    console.error("Auth Engine Exception:", err)
    return { success: false, error: "Internal Telemetry Exception" }
  } finally {
    limit.release()
  }
}

export async function terminateAdminSession() {
  const cookieStore = await cookies()
  cookieStore.delete(ADMIN_COOKIE)
  return { success: true }
}

/** Form action for the admin "Terminate Session" buttons: end the session, then go to login. */
export async function logoutAdmin() {
  const cookieStore = await cookies()
  cookieStore.delete(ADMIN_COOKIE)
  redirect('/admin-login')
}
