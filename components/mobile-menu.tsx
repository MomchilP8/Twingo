'use client'

import { useEffect } from 'react'
import {
  ChevronRight,
  Heart,
  House,
  Info,
  Search,
  Shield,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react'

export function MobileMenu({
  isOpen,
  onClose,
  onShop,
  onCategories,
  onSearch,
  onAbout,
  onAccount,
  onFavorites,
  onCart,
  authenticated,
  isAdmin,
}: {
  isOpen: boolean
  onClose: () => void
  onShop: () => void
  onCategories?: () => void
  onSearch: () => void
  onAbout: () => void
  onAccount: () => void
  onFavorites?: () => void
  onCart: () => void
  authenticated: boolean
  isAdmin?: boolean
}) {
  useEffect(() => {
    if (!isOpen) return
    const previousOverflow = document.body.style.overflow
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isOpen, onClose])

  const action = (handler: () => void) => {
    handler()
    onClose()
  }

  return (
    <>
      <button
        type="button"
        aria-label="Затвори менюто"
        aria-hidden={!isOpen}
        tabIndex={isOpen ? 0 : -1}
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
          isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />
      <aside
        inert={!isOpen || undefined}
        aria-label="Мобилна навигация"
        aria-hidden={!isOpen}
        className={`fixed inset-y-0 right-0 z-50 flex h-dvh w-[min(92vw,390px)] flex-col overflow-y-auto overscroll-contain border-l border-border bg-background px-5 pb-6 pt-5 shadow-2xl transition-transform duration-300 ease-out md:hidden ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-border pb-5">
          <div>
            <p className="text-lg font-black tracking-[.22em]">TWINGO</p>
            <p className="mt-1 text-[11px] text-muted-foreground">Технологии за всеки ден</p>
          </div>
          <button
            type="button"
            aria-label="Затвори меню"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-border transition hover:bg-muted active:scale-95"
          >
            <X size={21} />
          </button>
        </div>

        <nav className="mt-6 space-y-2" aria-label="Основна навигация">
          <button type="button" onClick={() => action(onShop)} className="flex min-h-14 w-full items-center gap-4 rounded-2xl bg-primary px-4 text-left font-bold text-primary-foreground shadow-sm transition active:scale-[.98]">
            <House size={19} />
            <span className="flex-1">Начало</span>
            <ChevronRight size={17} />
          </button>
          <button type="button" onClick={() => action(onShop)} className="flex min-h-14 w-full items-center gap-4 rounded-2xl border border-border px-4 text-left font-semibold transition hover:bg-muted active:scale-[.98]">
            <ShoppingBag size={19} />
            <span className="flex-1">Магазин</span>
            <ChevronRight size={17} />
          </button>
          {onCategories && (
            <button type="button" onClick={() => action(onCategories)} className="flex min-h-14 w-full items-center gap-4 rounded-2xl border border-border px-4 text-left font-semibold transition hover:bg-muted active:scale-[.98]">
              <ShoppingBag size={19} />
              <span className="flex-1">Категории</span>
              <ChevronRight size={17} />
            </button>
          )}
          <button type="button" onClick={() => action(onSearch)} className="flex min-h-14 w-full items-center gap-4 rounded-2xl border border-border px-4 text-left font-semibold transition hover:bg-muted active:scale-[.98]">
            <Search size={19} />
            <span className="flex-1">Търсене</span>
            <ChevronRight size={17} />
          </button>
          {onFavorites && (
            <button type="button" onClick={() => action(onFavorites)} className="flex min-h-14 w-full items-center gap-4 rounded-2xl border border-border px-4 text-left font-semibold transition hover:bg-muted active:scale-[.98]">
              <Heart size={19} />
              <span className="flex-1">Любими</span>
              <ChevronRight size={17} />
            </button>
          )}
          <button type="button" onClick={() => action(onAccount)} className="flex min-h-14 w-full items-center gap-4 rounded-2xl border border-border px-4 text-left font-semibold transition hover:bg-muted active:scale-[.98]">
            <UserRound size={19} />
            <span className="flex-1">{authenticated ? 'Профил' : 'Вход'}</span>
            <ChevronRight size={17} />
          </button>
          <button type="button" onClick={() => action(onCart)} className="flex min-h-14 w-full items-center gap-4 rounded-2xl border border-border px-4 text-left font-semibold transition hover:bg-muted active:scale-[.98]">
            <ShoppingBag size={19} />
            <span className="flex-1">Количка</span>
            <ChevronRight size={17} />
          </button>
          <button type="button" onClick={() => action(onAbout)} className="flex min-h-14 w-full items-center gap-4 rounded-2xl border border-border px-4 text-left font-semibold transition hover:bg-muted active:scale-[.98]">
            <Info size={19} />
            <span className="flex-1">За нас</span>
            <ChevronRight size={17} />
          </button>
          {isAdmin && (
            <a href="/admin" onClick={onClose} className="flex min-h-14 w-full items-center gap-4 rounded-2xl border border-accent/30 bg-accent/10 px-4 text-left font-semibold text-accent transition hover:bg-accent/15 active:scale-[.98]">
              <Shield size={19} />
              <span className="flex-1">Admin конзола</span>
              <ChevronRight size={17} />
            </a>
          )}
        </nav>

        <div className="mt-auto pt-8">
          <p className="mt-4 text-center text-[11px] text-muted-foreground">Доставка до 2 работни дни · Наложен платеж</p>
        </div>
      </aside>
    </>
  )
}
