'use server'

import { cookies } from 'next/headers'
import { ADMIN_COOKIE, ADMIN_SESSION_SECONDS, configuredPasscode, createAdminToken } from '../../lib/admin-auth'
import { safeEqual } from '../../lib/security'

export async function verifyAdminPasscode(formData: FormData) {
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
  } catch (err: any) {
    console.error("Auth Engine Exception:", err)
    return { success: false, error: "Internal Telemetry Exception" }
  }
}

export async function terminateAdminSession() {
  const cookieStore = await cookies()
  cookieStore.delete(ADMIN_COOKIE)
  return { success: true }
}