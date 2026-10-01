'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import {
  Check,
  ChevronLeft,
  Copy,
  Heart,
  LogOut,
  Package,
  Shield,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react'
import { collection, doc, onSnapshot, orderBy, query, setDoc, where } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase-client'
import { useAuth } from '@/components/auth-provider'
import { ProfileHome } from '@/components/profile-home'
import { money, type Product } from '@/lib/products'
import {
  ORDER_STATUS_LABELS,
  money as moneyCents,
  type OrderStatus,
  type StoreOrder,
} from '@/lib/store-types'

type ProfileView = 'home' | 'orders' | 'favorites'

export function UserProfileDashboard({
  onShop,
  allProducts,
  onAddToCart,
  onOpenProduct,
  initialTab = 'home',
}: {
  onShop: () => void
  allProducts: Product[]
  onAddToCart: (product: Product) => void
  onOpenProduct: (product: Product) => void
  initialTab?: ProfileView
}) {
  const { user, profile, logout, refreshProfile, updateUserProfile } = useAuth()
  const [view, setView] = useState<ProfileView>(initialTab)
  const [orders, setOrders] = useState<StoreOrder[]>([])
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [selectedOrder, setSelectedOrder] = useState<StoreOrder | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setView(initialTab)
  }, [initialTab])

  useEffect(() => {
    if (!auth.currentUser) return
    const ordersQuery = query(
      collection(db, 'orders'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    )
    setLoadingOrders(true)
    return onSnapshot(
      ordersQuery,
      (snapshot) => {
        setOrders(snapshot.docs.map((item) => {
          const data = item.data()
          return {
            id: item.id,
            orderNumber: data.orderNumber || `TW-${item.id.slice(0, 6)}`,
            userId: data.userId,
            totalCents: data.totalCents ?? Math.round((data.totalPrice ?? 0) * 100),
            paymentMethod: data.paymentMethod ?? 'cash_on_delivery',
            paymentStatus: data.paymentStatus ?? 'pending',
            orderStatus: data.orderStatus ?? 'pending',
            customer: data.customer ?? { firstName: '', lastName: '', email: '', phone: '' },
            shippingMethod: data.shippingMethod ?? 'econt_office',
            econtOfficeId: data.econtOfficeId ?? '',
            econtOfficeName: data.econtOfficeName ?? 'Офис на Еконт',
            econtOfficeAddress: data.econtOfficeAddress ?? '',
            city: data.city ?? '',
            workingHours: data.workingHours ?? '',
            items: data.items || data.products || [],
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          } as StoreOrder
        }))
        setLoadingOrders(false)
      },
      (error) => {
        console.error('Failed to load user orders:', error)
        setLoadingOrders(false)
      }
    )
  }, [])


  const displayName = profile?.firstName && profile?.lastName
    ? `${profile.firstName} ${profile.lastName}`
    : user?.displayName || user?.email?.split('@')[0] || 'Потребител'
  const isAdmin = user?.email?.toLowerCase() === 'momchilparpulev20a@gmail.com'
  const favoriteProducts = useMemo(
    () => allProducts.filter((product) => (profile?.favorites ?? []).includes(product.id)),
    [allProducts, profile?.favorites]
  )

  const formatDate = (raw: unknown) => {
    if (!raw) return ''
    if (typeof raw === 'object' && raw !== null && 'seconds' in raw) {
      return new Date(Number((raw as { seconds: number }).seconds) * 1000).toLocaleDateString('bg-BG', {
        day: '2-digit', month: 'short', year: 'numeric',
      })
    }
    return String(raw)
  }
  const signOut = async () => { await logout(); onShop() }
  const removeFavorite = async (productId: string) => {
    if (!auth.currentUser) return
    try {
      await setDoc(doc(db, 'users', auth.currentUser.uid), {
        favorites: (profile?.favorites ?? []).filter((id) => id !== productId),
      }, { merge: true })
      await refreshProfile()
    } catch (error) {
      console.error('Неуспешно премахване от любими:', error)
    }
  }
  const title = view === 'orders' ? 'Моите поръчки' : 'Любими'

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-muted/30 px-4 py-5 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-3xl">
        <button onClick={onShop} className="mb-5 inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-xs font-bold text-muted-foreground transition hover:bg-background hover:text-foreground">
          <ChevronLeft size={16} /> Към магазина
        </button>
        <header className="flex items-center justify-between gap-4 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60 sm:p-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-lg font-black text-primary-foreground shadow-md">{displayName[0]?.toUpperCase()}</div>
            <div className="min-w-0">
              <p className="mb-1 text-[10px] font-black uppercase tracking-[.2em] text-accent">Профил</p>
              <h1 className="truncate text-lg font-black tracking-tight sm:text-xl">{displayName}</h1>
              <p className="mt-1 truncate text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            {isAdmin && <a href="/admin" className="rounded-full bg-accent/15 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-accent-foreground">Admin</a>}
            <button onClick={signOut} aria-label="Изход" className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 text-xs font-bold text-muted-foreground transition hover:bg-muted hover:text-destructive"><LogOut size={15} /> Изход</button>
          </div>
        </header>

        {view === 'home' ? (
          <ProfileHome
            displayName={displayName}
            phone={profile?.phone || ''}
            onSave={updateUserProfile}
            orderCount={orders.length}
            favoriteCount={favoriteProducts.length}
            onNavigate={setView}
          />
        ) : (
          <div className="mt-6">
            <button onClick={() => setView('home')} className="mb-5 inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground"><ChevronLeft size={15} /> Профил</button>
            <h2 className="mb-8 text-3xl font-black tracking-tight sm:text-4xl">{title}</h2>
            {view === 'orders' && (
              <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                {loadingOrders ? <p className="p-8 text-center text-sm text-muted-foreground">Зареждане…</p> : orders.length === 0 ? <div className="p-10 text-center"><Package className="mx-auto text-muted-foreground" /><p className="mt-3 text-sm font-bold">Все още нямаш поръчки.</p><button onClick={onShop} className="mt-4 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground">Към магазина</button></div> : orders.map((order) => {
                  const status = ORDER_STATUS_LABELS[order.orderStatus as OrderStatus] || { label: order.orderStatus, color: 'bg-muted text-foreground' }
                  return <div key={order.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-black">#{order.orderNumber}</p><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${status.color}`}>{status.label}</span></div><p className="mt-1 text-xs text-muted-foreground">{formatDate(order.createdAt)} · {order.items.length} продукта</p></div><div className="flex items-center justify-between gap-4 sm:justify-end"><p className="font-black">{moneyCents(order.totalCents)}</p><button onClick={() => setSelectedOrder(order)} className="min-h-10 rounded-full border border-border px-4 text-xs font-bold">Детайли</button></div></div>
                })}</div>
            )}
            {view === 'favorites' && (favoriteProducts.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{favoriteProducts.map((product) => <div key={product.id} className="overflow-hidden rounded-2xl border border-border bg-card"><button onClick={() => onOpenProduct(product)} className="relative block aspect-square w-full bg-muted"><Image src={product.image || ''} alt={product.name} fill className="object-contain p-2" /></button><div className="p-3"><p className="truncate text-xs font-bold">{product.name}</p><p className="mt-1 text-sm font-black">{money(product.price)}</p><div className="mt-3 flex gap-2"><button onClick={() => onAddToCart(product)} className="flex min-h-9 flex-1 items-center justify-center gap-1 rounded-full bg-primary text-[10px] font-bold text-primary-foreground"><ShoppingBag size={13} /> Добави</button><button onClick={() => removeFavorite(product.id)} className="rounded-full border border-border px-3 text-destructive"><Trash2 size={14} /></button></div></div></div>)}</div> : <div className="border border-dashed border-border p-10 text-center"><Heart className="mx-auto text-muted-foreground" /><p className="mt-3 text-sm font-bold">Нямаш любими продукти.</p><button onClick={onShop} className="mt-4 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground">Разгледай продуктите</button></div>)}
          </div>
        )}
      </div>

      {selectedOrder && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm" role="dialog" aria-modal="true">
        <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-background p-5 shadow-2xl sm:p-7">
          <button onClick={() => setSelectedOrder(null)} className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-muted"><X size={19} /></button>
          <div className="pr-8"><p className="text-xs text-muted-foreground">Поръчка</p><h3 className="mt-1 text-xl font-black">#{selectedOrder.orderNumber}</h3><p className="mt-1 text-xs text-muted-foreground">{formatDate(selectedOrder.createdAt)}</p></div>
          <div className="mt-5 space-y-3"><div className="border border-border p-4"><p className="text-xs font-bold text-muted-foreground">Доставка</p><p className="mt-1 text-sm font-bold">{selectedOrder.econtOfficeName}</p><p className="text-xs text-muted-foreground">{selectedOrder.city}, {selectedOrder.econtOfficeAddress}</p></div><div className="divide-y divide-border border border-border p-4">{selectedOrder.items.map((item, index) => <div key={`${item.id}-${index}`} className="flex justify-between gap-3 py-2 text-sm"><span><span className="block font-bold">{item.name}</span><span className="text-xs text-muted-foreground">{item.quantity} бр. · {moneyCents(item.priceCents)} / бр.</span></span><span className="shrink-0 font-black">{moneyCents(item.priceCents * item.quantity)}</span></div>)}</div><div className="flex items-center justify-between bg-muted p-4"><span className="text-xs font-bold">Крайна сума</span><span className="text-lg font-black text-accent">{moneyCents(selectedOrder.totalCents)}</span></div></div>
          <button onClick={async () => { await navigator.clipboard.writeText(selectedOrder.orderNumber); setCopied(true); setTimeout(() => setCopied(false), 1800) }} className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-xs font-bold text-muted-foreground">{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Копирано' : 'Копирай номера'}</button>
        </div>
      </div>}
    </main>
  )
}
