'use client'
import { Check, CircleAlert, CircleCheck, Clock, Copy, ExternalLink, Loader, Printer, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { ErrorNote, Loading } from '@/components/brand'
import { Panel, Row } from '@/components/ui-bits'
import { Button, buttonVariants } from '@/components/ui/button'
import { dateTime, errorText, groupToken, kwh, rupiah, txCode } from '@/lib/format'
import { supabase } from '@/lib/supabase'

const fetchTx = (id: string) => supabase.from('transactions')
  .select('*, meters!inner(id, label, idpel, customer_name, tariff, power_va, properties(name))')
  .eq('id', id).maybeSingle().throwOnError().then(({ data }) => data)
type Tx = NonNullable<Awaited<ReturnType<typeof fetchTx>>>

const REFUND: Record<string, string> = {
  SUCCEEDED: 'Dana sudah dikembalikan ke metode pembayaran Anda.',
  PENDING: 'Pengembalian dana sedang diproses Xendit.',
  DIMINTA: 'Pengembalian dana sedang diminta.',
  MANUAL: 'Pengembalian dana otomatis tidak tersedia untuk metode ini dan perlu ditangani manual oleh tim ListrikKu.',
}

const HEADING: Record<Tx['status'], [LucideIcon, string, string]> = {
  menunggu_bayar: [Clock, 'bg-amber-100 text-amber-900', 'Selesaikan pembayaran'],
  dibayar: [Loader, 'bg-blue-100 text-blue-800', 'Pembayaran diterima'],
  diproses: [Loader, 'bg-blue-100 text-blue-800', 'Token sedang diproses'],
  sukses: [CircleCheck, 'bg-green-100 text-green-800', 'Pembelian token berhasil'],
  gagal: [CircleAlert, 'bg-red-100 text-red-800', 'Pembelian gagal'],
  refund: [CircleAlert, 'bg-red-100 text-red-800', 'Pembelian gagal'],
}

function Heading({ tx }: { tx: Tx }) {
  const [Icon, color, title] = HEADING[tx.status]
  return (
    <div role="status" className="grid justify-items-center gap-2 text-center">
      <span className={`grid size-12 place-items-center rounded-full ${color}`}><Icon className="size-6" aria-hidden /></span>
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-xs text-muted-foreground">{dateTime(tx.completed_at ?? tx.created_at)} · <span className="font-mono">{txCode(tx.id)}</span></p>
    </div>
  )
}

function Waiting({ tx, refresh }: { tx: Tx; refresh: () => Promise<void> }) {
  const [checked, setChecked] = useState(false)
  if (!tx.payment_url) return <p className="text-center text-sm text-muted-foreground">Tautan pembayaran sedang disiapkan…</p>
  return (
    <div className="grid gap-3">
      <p className="text-center text-sm text-muted-foreground">
        Pilih QRIS, virtual account, atau e-wallet di halaman Xendit.
        {tx.payment_expires_at && ` Bayar sebelum ${dateTime(tx.payment_expires_at)}.`}
      </p>
      <a href={tx.payment_url} className={buttonVariants()}><ExternalLink aria-hidden />Bayar {rupiah(tx.amount + tx.fee)} di Xendit</a>
      <Button variant="outline" onClick={() => refresh().then(() => setChecked(true))}>Cek status pembayaran</Button>
      {checked && <p role="status" className="text-center text-sm text-muted-foreground">Pembayaran belum kami terima. Halaman ini diperbarui otomatis.</p>}
    </div>
  )
}

function Token({ tx, refresh }: { tx: Tx; refresh: () => Promise<void> }) {
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(tx.token_code!)
      setCopied(true)
    } catch {
      setError('Tidak bisa menyalin otomatis. Blok angkanya, lalu salin manual.')
    }
  }
  async function markFilled() {
    const result = await supabase.from('transactions').update({ filled_at: new Date().toISOString() }).eq('id', tx.id)
    if (result.error) return setError(result.error.message)
    await refresh()
  }

  return (
    <div className="grid gap-3">
      <div className="grid gap-3 rounded-lg border border-blue-200 bg-accent p-4 sm:flex sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-primary">Kode token listrik (20 digit){tx.simulated && ' · SIMULASI'}</p>
          <p className="mt-1 font-mono text-lg font-semibold text-primary sm:text-xl">{groupToken(tx.token_code!)}</p>
        </div>
        <Button className="no-print" onClick={copy}>
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}{copied ? 'Tersalin' : 'Salin token'}
        </Button>
      </div>
      {tx.filled_at
        ? <p className="flex items-center justify-center gap-2 text-sm font-medium text-green-800"><CircleCheck className="size-4" aria-hidden />Sudah diisi ke meter {dateTime(tx.filled_at)}</p>
        : <Button variant="outline" className="no-print" onClick={markFilled}>Tandai sudah diisi ke meter</Button>}
      <ErrorNote>{error}</ErrorNote>
    </div>
  )
}

export default function TransactionPage() {
  const { id } = useParams<{ id: string }>()
  const [tx, setTx] = useState<Tx | null>()
  const [error, setError] = useState('')
  const refresh = useCallback(
    async () => {
      try {
        setTx(await fetchTx(id))
        setError('')
      } catch (cause) {
        setError(errorText(cause))
      }
    },
    [id],
  )
  const failed = tx?.status === 'gagal' || tx?.status === 'refund'
  const waitingRefund = failed && tx?.paid_at && (!tx.refund_status || tx.refund_status === 'DIMINTA')
  const settled = tx === null || tx?.status === 'sukses' || (failed && !waitingRefund)
  useEffect(() => {
    if (settled) return
    const first = setTimeout(refresh)
    const timer = setInterval(refresh, 4000)
    return () => { clearTimeout(first); clearInterval(timer) }
  }, [refresh, settled])

  if (tx === undefined) return error ? <ErrorNote>{error}</ErrorNote> : <Loading />
  if (!tx) return <ErrorNote>Transaksi tidak ditemukan.</ErrorNote>
  return (
    <Panel className="grid gap-6">
      <Heading tx={tx} />
      {tx.status === 'menunggu_bayar' && <Waiting tx={tx} refresh={refresh} />}
      {(tx.status === 'dibayar' || tx.status === 'diproses') && (
        <p className="text-center text-sm text-muted-foreground">Pembayaran Anda sudah tercatat. Kalau penyedia token lambat, statusnya dicek ulang berkala tanpa membeli dua kali.</p>
      )}
      {tx.status === 'sukses' && <Token tx={tx} refresh={refresh} />}
      {failed && (
        <div className="grid gap-1 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <p className="font-medium">{tx.fail_reason}</p>
          <p>{tx.paid_at ? REFUND[tx.refund_status ?? 'DIMINTA'] ?? REFUND.PENDING : 'Anda belum ditagih.'}</p>
        </div>
      )}
      <ErrorNote>{error}</ErrorNote>
      <dl className="rounded-lg border px-4">
        <Row label="Unit">{tx.meters.properties ? `${tx.meters.properties.name} · ` : ''}{tx.meters.label}</Row>
        <Row label="ID pelanggan"><span className="font-mono">{tx.meters.idpel}</span></Row>
        <Row label="Nama pelanggan">{tx.meters.customer_name}</Row>
        <Row label="Tarif / daya">{tx.meters.tariff} / {tx.meters.power_va} VA</Row>
        {tx.kwh && <Row label="Jumlah kWh">+{kwh(tx.kwh)}</Row>}
      </dl>
      <dl>
        <Row label="Nominal token">{rupiah(tx.amount)}</Row>
        <Row label="Biaya admin">{rupiah(tx.fee)}</Row>
        <Row label={tx.paid_at ? 'Total dibayar' : 'Total'}><span className="text-lg text-primary">{rupiah(tx.amount + tx.fee)}</span></Row>
      </dl>
      <div className="no-print flex flex-wrap justify-between gap-2">
        {tx.status === 'sukses' && <Button variant="outline" onClick={() => print()}><Printer aria-hidden />Simpan struk</Button>}
        {failed && <Link href={`/beli/${tx.meters.id}`} className={buttonVariants({ variant: 'outline' })}>Beli lagi</Link>}
        <Link href="/dasbor" className={buttonVariants({ variant: tx.status === 'menunggu_bayar' ? 'ghost' : 'default', className: 'ml-auto' })}>Kembali ke dasbor</Link>
      </div>
    </Panel>
  )
}
