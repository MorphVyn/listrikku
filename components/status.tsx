import { CircleAlert, CircleCheck, Clock, Loader, RotateCcw, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

const TONE = {
  ok: 'border-green-200 bg-green-50 text-green-800',
  info: 'border-blue-200 bg-blue-50 text-blue-800',
  warn: 'border-amber-200 bg-amber-50 text-amber-900',
  bad: 'border-red-200 bg-red-50 text-red-800',
}

export function Pill({ tone, icon: Icon, children }: { tone: keyof typeof TONE; icon: LucideIcon; children: string }) {
  return <Badge className={`h-6 ${TONE[tone]}`}><Icon aria-hidden />{children}</Badge>
}

const TX = {
  menunggu_bayar: ['warn', Clock, 'Menunggu bayar'],
  dibayar: ['info', Loader, 'Sudah dibayar'],
  diproses: ['info', Loader, 'Diproses'],
  sukses: ['ok', CircleCheck, 'Berhasil'],
  gagal: ['bad', CircleAlert, 'Gagal'],
  refund: ['info', RotateCcw, 'Refund'],
} as const

export function TxStatus({ status }: { status: keyof typeof TX }) {
  const [tone, icon, label] = TX[status]
  return <Pill tone={tone} icon={icon}>{label}</Pill>
}

export function MeterStatus({ meter }: { meter: { alerts: string[]; estimate: unknown } }) {
  if (!meter.alerts.length) {
    return meter.estimate
      ? <Pill tone="ok" icon={CircleCheck}>Aman</Pill>
      : <span className="text-xs text-muted-foreground">Belum ada peringatan</span>
  }
  return (
    <span className="flex flex-wrap gap-1">
      {meter.alerts.map((alert) => <Pill key={alert} tone="warn" icon={CircleAlert}>{alert}</Pill>)}
    </span>
  )
}
