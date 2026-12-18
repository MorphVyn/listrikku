'use client'
import { Bell, Gauge, History, LogOut, Plus } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Disclaimer, Logo, TestModeNotice } from '@/components/brand'
import { RequireSession } from '@/components/session'
import { Button, buttonVariants } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'

const NAV = [
  { href: '/dasbor', label: 'Ringkasan Meter', short: 'Meter', icon: Gauge },
  { href: '/pengingat', label: 'Pengingat & Anggaran', short: 'Pengingat', icon: Bell },
  { href: '/riwayat', label: 'Riwayat Transaksi', short: 'Riwayat', icon: History },
]

export default function AppLayout({ children }: LayoutProps<'/'>) {
  const path = usePathname()
  return (
    <RequireSession>
      <div className="md:grid md:grid-cols-[15rem_1fr]">
        <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r bg-card p-4 md:flex">
          <Link href="/dasbor" className="px-2"><Logo /></Link>
          <nav aria-label="Menu utama" className="grid gap-1">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted aria-[current]:bg-accent aria-[current]:text-primary">
                <Icon className="size-4" aria-hidden />{label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto grid gap-3">
            <Button variant="ghost" className="justify-start" onClick={() => supabase.auth.signOut()}>
              <LogOut aria-hidden />Keluar
            </Button>
            <Disclaimer />
          </div>
        </aside>

        <div className="min-w-0 pb-24 md:pb-8">
          <TestModeNotice />
          <header className="flex items-center justify-between border-b bg-card px-4 py-3 md:justify-end md:px-8">
            <Link href="/dasbor" className="md:hidden"><Logo /></Link>
            <div className="flex gap-1">
              <Link href="/tambah" className={buttonVariants({ size: 'sm' })}>
                <Plus aria-hidden />Tambah<span className="max-sm:sr-only"> meter</span>
              </Link>
              <Button variant="ghost" size="sm" className="md:hidden" onClick={() => supabase.auth.signOut()}>
                <LogOut aria-hidden /><span className="sr-only">Keluar</span>
              </Button>
            </div>
          </header>
          <main className="mx-auto grid max-w-6xl gap-6 p-4 md:p-8">{children}</main>
          <div className="px-4 md:hidden"><Disclaimer /></div>
        </div>

        <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 border-t bg-card md:hidden">
          {NAV.map(({ href, short, icon: Icon }) => (
            <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}
              className="grid justify-items-center gap-1 py-2.5 text-xs font-medium text-muted-foreground aria-[current]:text-primary">
              <Icon className="size-5" aria-hidden />{short}
            </Link>
          ))}
        </nav>
      </div>
    </RequireSession>
  )
}
