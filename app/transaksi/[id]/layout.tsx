import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { Disclaimer, Logo, TestModeNotice } from '@/components/brand'
import { RequireSession } from '@/components/session'

export default function TransactionLayout({ children }: LayoutProps<'/transaksi/[id]'>) {
  return (
    <RequireSession>
      <TestModeNotice />
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-2xl items-center justify-between p-4">
          <Logo />
          <Link href="/riwayat" className="no-print flex items-center gap-2 py-2 text-sm font-medium"><ArrowLeft className="size-4" aria-hidden />Riwayat</Link>
        </div>
      </header>
      <main className="mx-auto grid max-w-2xl gap-6 p-4 md:py-8">{children}<Disclaimer /></main>
    </RequireSession>
  )
}
