import { NextResponse } from 'next/server'
import { FieldValue } from 'firebase-admin/firestore'
import { adminDb } from '@/lib/firebase-admin'
import { requireAdmin } from '@/lib/server-auth'

function parseProductPayload(value: unknown) {
  const data = value as Record<string, unknown>
  const name = typeof data.name === 'string' ? data.name.trim() : ''
  const category = typeof data.category === 'string' ? data.category.trim() : ''
  const priceCents = Number(data.priceCents)
  const stock = Number(data.stock)
  const soldCount = Number(data.soldCount)
  const oldPriceCents = Number(data.oldPriceCents)
  const images = Array.isArray(data.images)
    ? data.images.filter((image): image is string => typeof image === 'string' && Boolean(image.trim())).map((image) => image.trim())
    : []

  if (!name || !category || !Number.isSafeInteger(priceCents) || priceCents < 0 || !Number.isSafeInteger(stock) || stock < 0) {
    throw new Error('Моля, попълнете коректно име, категория, цена и наличност.')
  }

  return {
    name,
    category,
    brand: typeof data.brand === 'string' ? data.brand.trim() : '',
    description: typeof data.description === 'string' ? data.description.trim() : '',
    image: typeof data.image === 'string' ? data.image.trim() : '',
    images,
    badge: typeof data.badge === 'string' ? data.badge.trim() : '',
    priceCents,
    oldPriceCents: Number.isSafeInteger(oldPriceCents) && oldPriceCents > 0 ? oldPriceCents : 0,
    stock,
    soldCount: Number.isSafeInteger(soldCount) && soldCount >= 0 ? soldCount : 0,
    preOrder: data.preOrder === true,
    active: data.active !== false,
  }
}

export async function GET(request: Request) {
  try {
    await requireAdmin(request)
    const snapshot = await adminDb.collection('products').orderBy('name').get()
    return NextResponse.json(
      snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }))
    )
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
            ? 'Моля, влезте в профила си.'
            : 'Нямате администраторски права.',
      },
      { status: isConfigError ? 503 : isTokenError || isAuth ? 401 : 403 }
    )
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin(request)
    const product = parseProductPayload(await request.json())
    const ref = await adminDb.collection('products').add({
      ...product,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    return NextResponse.json({ id: ref.id, ...product }, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Продуктът не беше създаден.' },
      { status: 400 }
    )
  }
}
