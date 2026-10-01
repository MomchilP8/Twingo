import 'server-only'
import { cookies, headers } from 'next/headers'
import { adminAuth, firebaseAdminConfigured } from '@/lib/firebase-admin'

export const SESSION_COOKIE = 'twingo_id_token'

// Only this configured email may access the admin console and admin APIs.
export const ALLOWED_ADMIN_EMAIL =
  process.env.ADMIN_EMAIL?.trim().replace(/^['"]|['"]$/g, '') ||
  'momchilparpulev20a@gmail.com'

/**
 * Extracts the Firebase ID token from Request headers, next/headers, or cookies.
 */
export async function extractToken(request?: Request): Promise<string | null> {
  // 1. Check Authorization header from passed Request
  if (request) {
    const authHeader = request.headers.get('authorization')
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.slice(7).trim()
    }
  }

  // 2. Check Authorization header from Next.js headers()
  try {
    const nextHeaders = await headers()
    const authHeader = nextHeaders.get('authorization')
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.slice(7).trim()
    }
  } catch {
    // headers() might not be available in certain contexts
  }

  // 3. Check session cookie
  try {
    const cookieStore = await cookies()
    const cookieToken = cookieStore.get(SESSION_COOKIE)?.value
    if (cookieToken) return cookieToken
  } catch {
    // cookies() might not be available in certain contexts
  }

  return null
}

export async function requireUser(request?: Request) {
  const token = await extractToken(request)
  if (!token) throw new Error('UNAUTHENTICATED')
  const decoded = await adminAuth.verifyIdToken(token)
  return decoded
}

/**
 * Verifies that the current request belongs strictly to the single allowed admin.
 */
export async function requireAdmin(request?: Request) {
  if (!firebaseAdminConfigured) throw new Error('FIREBASE_ADMIN_NOT_CONFIGURED')
  const token = await extractToken(request)
  if (!token) throw new Error('UNAUTHENTICATED')

  let decoded
  try {
    decoded = await adminAuth.verifyIdToken(token)
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code: unknown }).code)
        : 'unknown'
    throw new Error(`ADMIN_TOKEN_INVALID:${code}`)
  }

  const email = decoded.email?.toLowerCase().trim()
  if (email !== ALLOWED_ADMIN_EMAIL.toLowerCase()) {
    console.warn('[Admin Auth] Rejected email:', email || '(missing)')
    throw new Error('FORBIDDEN')
  }

  return decoded
}
