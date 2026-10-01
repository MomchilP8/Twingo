import { NextResponse } from 'next/server'
import { FieldValue, type DocumentData, type DocumentReference } from 'firebase-admin/firestore'
import { adminAuth, adminDb } from '@/lib/firebase-admin'
import { extractToken } from '@/lib/server-auth'
import { PRODUCTS } from '@/lib/products'
import type { OrderStatus } from '@/lib/store-types'

const clean = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

export async function POST(request: Request) {
  try {
    const token = await extractToken(request)
    if (!token) {
      return NextResponse.json(
        { error: 'Моля, влезте в профила си преди да завършите поръчката.' },
        { status: 401 }
      )
    }

    let decoded: { uid: string; email?: string }
    try {
      decoded = await adminAuth.verifyIdToken(token)
    } catch {
      return NextResponse.json(
        { error: 'Сесията ви е изтекла. Моля, влезте отново в профила си.' },
        { status: 401 }
      )
    }

    let body: Record<string, unknown>
    try {
      body = (await request.json()) as Record<string, unknown>
    } catch {
      return NextResponse.json({ error: 'Невалидни данни за поръчката.' }, { status: 400 })
    }

    const rawItems = Array.isArray(body.items)
      ? (body.items as Array<{ id?: string; quantity?: number }>)
      : []
    const itemQuantities = new Map<string, number>()
    for (const item of rawItems) {
      const id = clean(item.id)
      const quantity = Number(item.quantity)
      if (!id || !Number.isSafeInteger(quantity) || quantity < 1) {
        return NextResponse.json({ error: 'Невалидни продукти или количества.' }, { status: 400 })
      }
      itemQuantities.set(id, (itemQuantities.get(id) ?? 0) + quantity)
    }
    const items = Array.from(itemQuantities, ([id, quantity]) => ({ id, quantity }))
    const customer = (body.customer as Record<string, unknown>) ?? {}
    const office = (body.econtOffice as Record<string, unknown>) ?? {}

    if (!items.length) {
      return NextResponse.json({ error: 'Количката ви е празна.' }, { status: 400 })
    }

    const firstName = clean(customer.firstName)
    const lastName = clean(customer.lastName)
    const phone = clean(customer.phone)
    const email = clean(customer.email) || clean(decoded.email)

    if (!firstName || firstName.length < 2) {
      return NextResponse.json(
        { error: 'Моля, въведете валидно собствено име (минимум 2 букви).' },
        { status: 400 }
      )
    }
    if (!lastName || lastName.length < 2) {
      return NextResponse.json(
        { error: 'Моля, въведете валидна фамилия (минимум 2 букви).' },
        { status: 400 }
      )
    }
    if (!phone || phone.replace(/\D/g, '').length < 7) {
      return NextResponse.json(
        { error: 'Моля, въведете валиден телефонен номер (напр. 0888 123 456).' },
        { status: 400 }
      )
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Моля, въведете валиден имейл адрес.' },
        { status: 400 }
      )
    }

    const officeName = clean(office.name)
    const officeCity = clean(office.city)
    const officeAddress = clean(office.address)
    const officeId = office.id ?? ''

    if (!officeName || !officeCity) {
      return NextResponse.json(
        { error: 'Моля, изберете конкретен офис на Еконт от списъка.' },
        { status: 400 }
      )
    }

    const orderRef = adminDb.collection('orders').doc()
    const orderNumber = `TW-${Math.floor(100000 + Math.random() * 900000)}`

    let calculatedTotalCents = 0
    const validatedItems: Array<{
      id: string
      name: string
      quantity: number
      priceCents: number
      totalCents: number
      image?: string
      oldStock: number
      newStock: number
      preOrder?: boolean
    }> = []

    await adminDb.runTransaction(async (transaction) => {
      const productReads = await Promise.all(
        items.map(async (item) => {
          const id = clean(item.id)
          const ref = adminDb.doc(`products/${id}`)
          return { item, ref, snapshot: await transaction.get(ref) }
        })
      )

      const productWrites: Array<{
        ref: DocumentReference
        data: DocumentData
        mode: 'set' | 'update'
      }> = []

      for (const { item, ref: productRef, snapshot: productSnap } of productReads) {
        const id = clean(item.id)
        const quantity = item.quantity
        if (!id) continue

        let productName = id
        let priceCents = 0
        let image = ''
        let currentStock = 50
        let oldStock = 0
        let preOrder = false

        if (productSnap.exists) {
          const pData = productSnap.data()!
          if (pData.active === false) {
            throw new Error(`Продуктът "${pData.name || id}" вече не е наличен.`)
          }
          productName = clean(pData.name) || id
          priceCents = Number(pData.priceCents) || 0
          image = clean(pData.image)
          currentStock = Number(pData.stock)
          preOrder = pData.preOrder === true
          if (!Number.isSafeInteger(currentStock) || currentStock < 0) {
            throw new Error(`Невалидна наличност за "${productName}".`)
          }

          if (!preOrder && currentStock < quantity) {
            throw new Error(`Няма достатъчна наличност от "${productName}". Налични: ${currentStock} бр.`)
          }
          oldStock = currentStock

          productWrites.push({
            ref: productRef,
            mode: 'update',
            data: {
              ...(preOrder ? {} : { stock: Math.max(0, currentStock - quantity) }),
              soldCount: FieldValue.increment(quantity),
              updatedAt: FieldValue.serverTimestamp(),
            },
          })
        } else {
          const staticP = PRODUCTS.find((p) => p.id === id)
          if (!staticP) throw new Error('Продуктът вече не съществува.')
          productName = staticP.name
          priceCents = Math.round(staticP.price * 100)
          image = staticP.image
          currentStock = staticP.stock
          preOrder = staticP.preOrder === true
          if (!preOrder && currentStock < quantity) {
            throw new Error(`Няма достатъчна наличност от "${productName}".`)
          }
          oldStock = currentStock
          productWrites.push({
            ref: productRef,
            mode: 'set',
            data: {
            name: staticP.name,
            category: staticP.category,
            brand: staticP.brand,
            priceCents,
            stock: preOrder ? currentStock : Math.max(0, currentStock - quantity),
            soldCount: quantity,
            image: staticP.image,
            description: staticP.description,
            badge: staticP.badge || '',
            active: true,
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
            },
          })
        }

        const itemTotalCents = priceCents * quantity
        calculatedTotalCents += itemTotalCents

        validatedItems.push({
          id,
          name: productName,
          quantity,
          priceCents,
          totalCents: itemTotalCents,
          image,
          oldStock,
          newStock: preOrder ? oldStock : oldStock - quantity,
          preOrder,
        })
      }

      if (validatedItems.length === 0) {
        throw new Error('Няма валидни артикули за поръчка.')
      }

      for (const write of productWrites) {
        if (write.mode === 'update') transaction.update(write.ref, write.data)
        else transaction.set(write.ref, write.data)
      }

      const initialStatus: OrderStatus = 'pending'

      transaction.set(orderRef, {
        orderId: orderRef.id,
        orderNumber,
        userId: decoded.uid,
        customerName: `${firstName} ${lastName}`,
        customerEmail: email,
        customerPhone: phone,
        customer: {
          firstName,
          lastName,
          email,
          phone,
        },
        products: validatedItems,
        items: validatedItems,
        totalPrice: calculatedTotalCents / 100,
        totalCents: calculatedTotalCents,
        currency: 'EUR',
        paymentMethod: 'cash_on_delivery',
        paymentStatus: 'pending',
        shippingMethod: 'econt_office',
        econtOfficeId: officeId,
        econtOfficeName: officeName,
        econtOfficeAddress: officeAddress || officeName,
        city: officeCity,
        workingHours: clean(office.workingHours),
        orderStatus: initialStatus,
        stockReserved: true,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })

      for (const item of validatedItems) {
        if (item.preOrder) continue
        const historyRef = adminDb.collection('inventoryHistory').doc()
        transaction.set(historyRef, {
          productId: item.id,
          oldStock: item.oldStock,
          newStock: item.newStock,
          difference: -item.quantity,
          reason: `Order #${orderNumber}`,
          orderId: orderRef.id,
          createdAt: FieldValue.serverTimestamp(),
          admin: 'system',
        })
      }
    })

    return NextResponse.json(
      {
        ok: true,
        orderId: orderRef.id,
        orderNumber,
        totalCents: calculatedTotalCents,
        message: 'Поръчката е приета успешно!',
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('[Create Order Error]:', error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Възникна грешка при създаване на поръчката.',
      },
      { status: 400 }
    )
  }
}
