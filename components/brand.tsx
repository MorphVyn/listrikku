import { Zap } from 'lucide-react'
import { SIMULATED } from '@/supabase/functions/_shared/ppob'

export const Logo = () => (
  <span className="flex items-center gap-2 text-lg font-semibold">
    <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
      <Zap className="size-4" aria-hidden />
    </span>
    ListrikKu
  </span>
)

export const Disclaimer = () => (
  <p className="text-xs text-muted-foreground">ListrikKu adalah layanan independen, bukan aplikasi resmi PT PLN (Persero).</p>
)

export const TestModeNotice = () => SIMULATED && (
  <p className="no-print bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-950">
    Mode uji: pembayaran memakai sandbox dan token hanya simulasi, tidak bisa dimasukkan ke meter.
  </p>
)

export const ErrorNote = ({ children }: { children: string }) => children && (
  <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-destructive">{children}</p>
)

export const Loading = () => <p role="status" className="p-8 text-center text-sm text-muted-foreground">Memuat…</p>
