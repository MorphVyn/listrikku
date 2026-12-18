'use client'
import { Download } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { ErrorNote, Loading } from '@/components/brand'
import { TxStatus } from '@/components/status'
import { PageTitle, Panel, SearchInput, Stat } from '@/components/ui-bits'
import { Button } from '@/components/ui/button'
import { downloadCsv } from '@/lib/csv'
import { dateTime, groupToken, kwh, rupiah, txCode } from '@/lib/format'
import { useTransactions } from '@/lib/meters'

const FILTERS = [
  { label: 'Semua', statuses: null },
  { label: 'Berhasil', statuses: ['sukses'] },
  { label: 'Berjalan', statuses: ['menunggu_bayar', 'dibayar', 'diproses'] },
  { label: 'Gagal', statuses: ['gagal', 'refund'] },
]

export default function HistoryPage() {
  const { data: transactions, error } = useTransactions()
  const [filter, setFilter] = useState(FILTERS[0])
  const [query, setQuery] = useState('')
  if (!transactions) return error ? <ErrorNote>{error}</ErrorNote> : <Loading />

  const shown = transactions.filter((tx) =>
    (!filter.statuses || filter.statuses.includes(tx.status)) &&
    `${tx.meters.label} ${tx.meters.properties?.name ?? ''} ${tx.meters.idpel} ${txCode(tx.id)}`.toLowerCase().includes(query.trim().toLowerCase()))
  const now = new Date()
  const month = transactions.filter((tx) => {
    const date = new Date(tx.created_at)
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
  })
  const success = month.filter((tx) => tx.status === 'sukses')

  const exportCsv = () => downloadCsv('riwayat-listrikku.csv', [
    ['Waktu', 'Referensi', 'Properti', 'Unit', 'ID pelanggan', 'Nominal (Rp)', 'Biaya admin (Rp)', 'kWh', 'Token', 'Status'],
    ...shown.map((tx) => [dateTime(tx.created_at), txCode(tx.id), tx.meters.properties?.name ?? '', tx.meters.label, tx.meters.idpel, tx.amount, tx.fee,
      tx.kwh && String(tx.kwh).replace('.', ','), tx.token_code && groupToken(tx.token_code), tx.status]),
  ])

  return (
    <>
      <PageTitle title="Riwayat Transaksi">Semua pembelian beserta kode tokennya.</PageTitle>
      <ErrorNote>{error}</ErrorNote>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Transaksi bulan ini" value={String(month.length)}>{success.length} berhasil</Stat>
        <Stat label="kWh terbeli" value={kwh(success.reduce((sum, tx) => sum + tx.kwh!, 0))}>bulan ini</Stat>
        <Stat label="Biaya admin" value={rupiah(success.reduce((sum, tx) => sum + tx.fee, 0))}>bulan ini</Stat>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => (
          <Button key={item.label} size="sm" variant={filter === item ? 'default' : 'outline'} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item.label}</Button>
        ))}
        <div className="flex w-full gap-2 lg:ml-auto lg:w-auto">
          <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} />
          <Button variant="outline" onClick={exportCsv} disabled={!shown.length}><Download aria-hidden />CSV</Button>
        </div>
      </div>
      <Panel className="p-0">
        <ul className="divide-y">
          {shown.map((tx) => (
            <li key={tx.id}>
              <Link href={`/transaksi/${tx.id}`} className="grid gap-2 p-4 text-sm hover:bg-muted/50 lg:grid-cols-[1fr_1.2fr_1fr_1.6fr_8rem] lg:items-center">
                <span>{dateTime(tx.created_at)}<span className="block font-mono text-xs text-muted-foreground">{txCode(tx.id)}</span></span>
                <span className="min-w-0"><span className="block font-medium break-words">{tx.meters.properties ? `${tx.meters.properties.name} · ` : ''}{tx.meters.label}</span><span className="font-mono text-xs text-muted-foreground">{tx.meters.idpel}</span></span>
                <span className="font-medium">{rupiah(tx.amount)}{tx.kwh && <span className="block text-xs font-normal text-muted-foreground">+{kwh(tx.kwh)}</span>}</span>
                <span className="font-mono text-xs">{tx.token_code ? groupToken(tx.token_code) : <span className="font-sans text-muted-foreground">{tx.fail_reason ?? 'Token belum tersedia'}</span>}</span>
                <span className="justify-self-start"><TxStatus status={tx.status} /></span>
              </Link>
            </li>
          ))}
        </ul>
        {!shown.length && <p className="p-8 text-center text-sm text-muted-foreground">{transactions.length ? 'Tidak ada transaksi yang cocok.' : 'Belum ada pembelian.'}</p>}
      </Panel>
    </>
  )
}
