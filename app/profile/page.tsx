'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { collection, onSnapshot } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase-client'
import { PRODUCTS, type Product } from '@/lib/products'
import { useAuth } from '@/components/auth-provider'
import { UserProfileDashboard } from '@/components/user-profile'
import { Navbar } from '@/components/navbar'

export default function ProfilePage() {
  const router = useRouter()
  const { user, loading } = useAuth()
  const [products, setProducts] = useState<Product[]>(PRODUCTS)
  const [initialTab, setInitialTab] = useState<'home' | 'favorites'>('home')
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  useEffect(() => {
    if (window.location.search.includes('tab=favorites')) setInitialTab('favorites')
  }, [])

  useEffect(() => {
    if (!loading && !user) router.replace('/')
  }, [loading, router, user])

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'products'),
      (snapshot) => {
        const mapped = snapshot.docs
          .map((item): Product | null => {
            const data = item.data()
            const fallback = PRODUCTS.find((product) => product.id === item.id)
            const image = String(data.image ?? fallback?.image ?? '')
            if (!image || data.active === false) return null
            return {
              id: item.id,
              name: String(data.name ?? fallback?.name ?? ''),
              category: String(data.category ?? fallback?.category ?? 'Други'),
              brand: String(data.brand ?? fallback?.brand ?? ''),
              price: Number(data.priceCents ?? Math.round((fallback?.price ?? 0) * 100)) / 100,
              oldPrice: data.oldPriceCents ? Number(data.oldPriceCents) / 100 : fallback?.oldPrice,
              image,
              images: Array.isArray(data.images) ? [image, ...data.images.filter((value): value is string => typeof value === 'string' && value !== image)] : fallback?.images,
              badge: data.badge ? String(data.badge) : fallback?.badge,
              description: String(data.description ?? fallback?.description ?? ''),
              stock: Number(data.stock ?? fallback?.stock ?? 0),
              soldCount: Number(data.soldCount ?? 0),
              preOrder: data.preOrder === true,
              active: true,
            } satisfies Product
          })
          .filter((product): product is Product => product !== null)
        if (mapped.length) setProducts(mapped)
      },
      (error) => console.error('Неуспешно зареждане на продуктите:', error)
    )
    return () => unsubscribe()
  }, [])

  const addToCart = (product: Product) => {
    try {
      const current = JSON.parse(localStorage.getItem('twingo-cart') ?? '[]')
      localStorage.setItem('twingo-cart', JSON.stringify(Array.isArray(current) ? [...current, product] : [product]))
    } catch (error) {
      console.error('Неуспешно добавяне в количката:', error)
    }
  }

  if (loading || !user) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Зареждане…</div>
  }

  return (
    <>
      <Navbar
        cartCount={0}
        favoritesCount={0}
        isMenuOpen={isMenuOpen}
        onMenuChange={setIsMenuOpen}
        onShop={() => router.push('/')}
        onCategories={() => router.push('/')}
        onSearch={() => router.push('/')}
        onAbout={() => router.push('/')}
        onAccount={() => undefined}
        onFavorites={() => router.push('/profile?tab=favorites')}
        onCart={() => router.push('/')}
        authenticated
        isAdmin={user.email?.toLowerCase() === 'momchilparpulev20a@gmail.com'}
      />
      <UserProfileDashboard
        onShop={() => router.push('/')}
        allProducts={products}
        onAddToCart={addToCart}
        onOpenProduct={() => router.push('/')}
        initialTab={initialTab}
      />
    </>
  )
}
