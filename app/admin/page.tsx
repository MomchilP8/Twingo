'use client'

import Link from 'next/link'
import { AdminConsole } from '@/components/admin-console'
import { useAuth } from '@/components/auth-provider'

const ADMIN_EMAIL = 'momchilparpulev20a@gmail.com'

export default function AdminPage() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Зареждане…
      </div>
    )
  }

  if (user?.email?.toLowerCase().trim() !== ADMIN_EMAIL) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <h1 className="text-2xl font-black">Нямате достъп</h1>
        <p className="text-sm text-muted-foreground">Влезте с администраторския акаунт.</p>
        <Link href="/" className="rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground">
          Към магазина
        </Link>
      </main>
    )
  }

  return <AdminConsole />
}
