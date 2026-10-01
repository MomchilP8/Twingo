import { NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase-admin'
import { requireAdmin } from '@/lib/server-auth'

export async function GET(request: Request) {
  try {
    await requireAdmin(request)
    const snapshot = await adminDb
      .collection('orders')
      .orderBy('createdAt', 'desc')
      .limit(200)
      .get()

    const orders = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }))

    return NextResponse.json(orders)
  } catch (error) {
    const isAuth = error instanceof Error && error.message === 'UNAUTHENTICATED'
    const isConfigError =
      error instanceof Error && error.message === 'FIREBASE_ADMIN_NOT_CONFIGURED'
    const isTokenError =
      error instanceof Error && error.message.startsWith('ADMIN_TOKEN_INVALID:')
    return NextResponse.json(
      {
        error: isConfigError
          ? 'Сървърът няма Firebase Admin настройки. Добавете FIREBASE_CLIENT_EMAIL и FIREBASE_PRIVATE_KEY.'
          : isTokenError
            ? `Firebase token-ът не е валиден за този проект (${error instanceof Error ? error.message.split(':')[1] : 'unknown'}). Излезте и влезте отново.`
          : isAuth
            ? 'Моля, влезте като администратор.'
            : 'Нямате администраторски права.',
      },
      { status: isConfigError ? 503 : isTokenError || isAuth ? 401 : 403 }
    )
  }
}
