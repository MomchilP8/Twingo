'use client'

import { useEffect, useState } from 'react'
import { ArrowUpRight, Heart, Package } from 'lucide-react'

export function ProfileHome({
  displayName,
  phone,
  onSave,
  orderCount,
  favoriteCount,
  onNavigate,
}: {
  displayName: string
  phone: string
  onSave: (data: { firstName: string; lastName: string; phone: string }) => Promise<void>
  orderCount: number
  favoriteCount: number
  onNavigate: (view: 'orders' | 'favorites') => void
}) {
  const [firstName, setFirstName] = useState(displayName.split(' ')[0] ?? '')
  const [lastName, setLastName] = useState(displayName.split(' ').slice(1).join(' '))
  const [phoneValue, setPhoneValue] = useState(phone)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setFirstName(displayName.split(' ')[0] ?? '')
    setLastName(displayName.split(' ').slice(1).join(' '))
    setPhoneValue(phone)
  }, [displayName, phone])

  const save = async () => {
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      await onSave({ firstName, lastName, phone: phoneValue })
      setEditing(false)
      setSaved(true)
      window.setTimeout(() => setSaved(false), 2200)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Промяната не беше запазена.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="mt-7 sm:mt-9" aria-labelledby="profile-content-title">
      <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/60 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.2em] text-accent">Лични данни</p>
          </div>
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} className="rounded-full bg-muted px-3.5 py-2 text-xs font-bold transition hover:bg-primary hover:text-primary-foreground">
              Редактирай
            </button>
          )}
        </div>
        {editing ? (
          <div className="mt-5 space-y-4">
            <label className="block"><span className="mb-1.5 block text-xs font-bold text-muted-foreground">Име</span><input value={firstName} onChange={(event) => setFirstName(event.target.value)} className="h-12 w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold outline-none focus:ring-2 focus:ring-ring" /></label>
            <label className="block"><span className="mb-1.5 block text-xs font-bold text-muted-foreground">Фамилия</span><input value={lastName} onChange={(event) => setLastName(event.target.value)} className="h-12 w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold outline-none focus:ring-2 focus:ring-ring" /></label>
            <label className="block"><span className="mb-1.5 block text-xs font-bold text-muted-foreground">Телефон</span><input type="tel" value={phoneValue} onChange={(event) => setPhoneValue(event.target.value)} placeholder="Добави телефон" className="h-12 w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold outline-none focus:ring-2 focus:ring-ring" /></label>
            {error && <p className="text-xs font-semibold text-destructive">{error}</p>}
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => { setEditing(false); setError('') }} className="min-h-11 flex-1 rounded-xl bg-muted px-4 text-xs font-bold">Отказ</button>
              <button type="button" onClick={save} disabled={saving} className="min-h-11 flex-1 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground disabled:opacity-60">{saving ? 'Запазване…' : 'Запази'}</button>
            </div>
          </div>
        ) : (
          <dl className="mt-5 space-y-4">
            <div><dt className="text-[11px] font-semibold text-muted-foreground">Име</dt><dd className="mt-1 truncate text-sm font-bold">{displayName}</dd></div>
            <div><dt className="text-[11px] font-semibold text-muted-foreground">Телефон</dt><dd className="mt-1 text-sm font-bold">{phone || 'Няма добавен телефон'}</dd></div>
          </dl>
        )}
        {saved && <p className="mt-3 text-xs font-bold text-emerald-600">Данните са запазени.</p>}
      </div>

      <div className="mt-7" aria-label="Профилни действия">
        <p className="mb-3 px-1 text-[10px] font-black uppercase tracking-[.2em] text-muted-foreground">Твоите покупки</p>
        <div className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border/60">
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="group flex min-h-[76px] w-full items-center gap-4 px-4 text-left transition hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:bg-muted sm:px-5"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent-foreground">
              <Package size={19} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-black">Моите поръчки</span>
              <span className="mt-1 block text-xs text-muted-foreground">{orderCount} поръчки</span>
            </span>
            <ArrowUpRight size={19} className="shrink-0 text-muted-foreground transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
          </button>
          <div className="mx-4 border-t border-border/70 sm:mx-5" />
          <button
            type="button"
            onClick={() => onNavigate('favorites')}
            className="group flex min-h-[76px] w-full items-center gap-4 px-4 text-left transition hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:bg-muted sm:px-5"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
              <Heart size={19} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-black">Любими</span>
              <span className="mt-1 block text-xs text-muted-foreground">{favoriteCount} продукта</span>
            </span>
            <ArrowUpRight size={19} className="shrink-0 text-muted-foreground transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
          </button>
        </div>
      </div>
    </section>
  )
}
