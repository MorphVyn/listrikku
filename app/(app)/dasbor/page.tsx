'use client'
import { Download } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { ErrorNote, Loading } from '@/components/brand'
import { MeterStatus } from '@/components/status'
import { PageTitle, Panel, SearchInput, Stat } from '@/components/ui-bits'
import { Button, buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { downloadCsv } from '@/lib/csv'
import { kwh, rupiah } from '@/lib/format'
import { useMeters, type Meter } from '@/lib/meters'

const ATTENTION = 'perhatian'

function MeterRow({ meter }: { meter: Meter }) {
  return (
    <li className="grid gap-3 p-4 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr_auto] lg:items-center">
      <div className="min-w-0">
        <p className="font-medium break-words">{meter.properties ? `${meter.properties.name} · ` : ''}{meter.label}</p>
        <p className="text-xs text-muted-foreground"><span className="font-mono">{meter.idpel}</span> · {meter.tariff} / {meter.power_va} VA</p>
      </div>
      <p className="text-sm">
        {meter.estimate
          ? <><span className="font-medium">± {kwh(meter.estimate.kwh)}</span><span className="block text-xs text-muted-foreground">perkiraan, {Math.floor(meter.estimate.daysLeft)} hari lagi</span></>
          : <span className="text-xs text-muted-foreground">Perkiraan sisa: data belum cukup</span>}
      </p>
      <p className="text-sm">
        {rupiah(meter.spent)}
        <span className="block text-xs text-muted-foreground">{meter.monthly_budget ? `dari ${rupiah(meter.monthly_budget)} bulan ini` : 'bulan ini'}</span>
      </p>
      <MeterStatus meter={meter} />
      <div className="flex flex-wrap gap-2">
        {meter.unfilled && <Link href={`/transaksi/${meter.unfilled}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>Lihat token</Link>}
        <Link href={`/pengingat?meter=${meter.id}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>Atur<span className="sr-only"> {meter.label}</span></Link>
        <Link href={`/beli/${meter.id}`} className={buttonVariants({ size: 'sm' })}>Beli token<span className="sr-only"> {meter.label}</span></Link>
      </div>
    </li>
  )
}

export default function DashboardPage() {
  const { data: meters, error } = useMeters()
  const [filter, setFilter] = useState('')
  const [query, setQuery] = useState('')
  if (!meters) return error ? <ErrorNote>{error}</ErrorNote> : <Loading />

  if (!meters.length) {
    return (
      <Panel className="grid justify-items-center gap-3 py-14 text-center">
        <h1 className="text-xl font-semibold">Belum ada meter</h1>
        <p className="max-w-sm text-sm text-muted-foreground">Tambahkan meter pertama dengan ID pelanggan 11–12 digit. Setelah itu Anda bisa membeli token dan memasang pengingat.</p>
        <Link href="/tambah" className={buttonVariants()}>Tambah meter pertama</Link>
      </Panel>
    )
  }

  const attention = meters.filter((m) => m.alerts.length)
  const properties = [...new Map(meters.flatMap((m) => m.property_id ? [[m.property_id, m.properties!.name] as const] : []))]
  const shown = meters.filter((m) =>
    (!filter || (filter === ATTENTION ? m.alerts.length : m.property_id === filter)) &&
    `${m.label} ${m.properties?.name ?? ''} ${m.idpel}`.toLowerCase().includes(query.trim().toLowerCase()))
  const spent = meters.reduce((sum, m) => sum + m.spent, 0)
  const budgeted = meters.filter((m) => m.monthly_budget)
  const budget = budgeted.reduce((sum, m) => sum + m.monthly_budget!, 0)
  const used = budget ? Math.round(budgeted.reduce((sum, m) => sum + m.spent, 0) / budget * 100) : 0

  const exportCsv = () => downloadCsv('rekap-meter-listrikku.csv', [
    ['Properti', 'Unit', 'ID pelanggan', 'Nama pelanggan', 'Tarif', 'Daya (VA)', 'Belanja bulan ini (Rp)', 'Anggaran (Rp)', 'Perkiraan sisa (kWh)', 'Peringatan'],
    ...shown.map((m) => [m.properties?.name ?? '', m.label, m.idpel, m.customer_name, m.tariff, m.power_va, m.spent, m.monthly_budget, m.estimate && m.estimate.kwh.toFixed(1).replace('.', ','), m.alerts.join(', ')]),
  ])

  return (
    <>
      <PageTitle title="Ringkasan Meter">Sisa kWh adalah perkiraan dari riwayat beli dan angka meter yang Anda catat.</PageTitle>
      <ErrorNote>{error}</ErrorNote>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total meter" value={`${meters.length} meter`}>{properties.length} properti</Stat>
        <Stat label="Perlu perhatian" value={`${attention.length} unit`}>{attention.length ? 'Lihat daftar di bawah' : 'Tidak ada peringatan'}</Stat>
        <Stat label="Belanja bulan ini" value={rupiah(spent)}>termasuk biaya admin</Stat>
        <Stat label="Anggaran bulanan" value={budget ? `${used}% terpakai` : 'Belum diatur'}>
          {budget > 0 && <Progress value={Math.min(100, used)} aria-label="Anggaran terpakai" className="mt-2" />}
        </Stat>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {[['', `Semua (${meters.length})`], [ATTENTION, `Perlu perhatian (${attention.length})`], ...properties].map(([value, label]) => (
          <Button key={value} size="sm" variant={filter === value ? 'default' : 'outline'} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</Button>
        ))}
        <div className="flex w-full gap-2 lg:ml-auto lg:w-auto">
          <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} />
          <Button variant="outline" onClick={exportCsv}><Download aria-hidden />CSV</Button>
        </div>
      </div>
      <Panel className="p-0">
        <ul className="divide-y">{shown.map((meter) => <MeterRow key={meter.id} meter={meter} />)}</ul>
        {!shown.length && <p className="p-8 text-center text-sm text-muted-foreground">Tidak ada meter yang cocok.</p>}
      </Panel>
    </>
  )
}
