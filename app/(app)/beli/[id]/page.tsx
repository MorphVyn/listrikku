'use client'
import { useParams, useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { ErrorNote, Loading } from '@/components/brand'
import { NominalPicker, PageTitle, Panel, Row } from '@/components/ui-bits'
import { Button } from '@/components/ui/button'
import { errorText, rupiah } from '@/lib/format'
import { useMeters } from '@/lib/meters'
import { callFunction, ServerError } from '@/lib/supabase'
import { ADMIN_FEE, NOMINALS } from '@/supabase/functions/_shared/pricing'

export default function BuyPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data: meters, error: loadError } = useMeters()
  const [chosen, setChosen] = useState<number>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const key = useRef('')

  if (!meters) return loadError ? <ErrorNote>{loadError}</ErrorNote> : <Loading />
  const meter = meters.find((m) => m.id === id)
  if (!meter) return <ErrorNote>Meter tidak ditemukan.</ErrorNote>

  const amount = chosen ?? meter.rule?.amount ?? 100_000
  const total = amount + ADMIN_FEE
  const overBudget = meter.monthly_budget && meter.spent + total > meter.monthly_budget

  async function buy() {
    setBusy(true)
    setError('')
    // Kunci yang sama dipakai ulang saat koneksi putus, supaya percobaan kedua tidak menjadi tagihan kedua.
    key.current ||= crypto.randomUUID()
    try {
      const tx = await callFunction<{ id: string }>('buy-token', { meter_id: id, amount, idempotency_key: key.current })
      router.push(`/transaksi/${tx.id}`)
    } catch (cause) {
      if (cause instanceof ServerError) key.current = ''
      setError(errorText(cause))
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6">
      <PageTitle title="Beli token">Token 20 digit muncul setelah pembayaran dikonfirmasi, lalu Anda ketik di meter.</PageTitle>
      <div className="grid items-start gap-6 md:grid-cols-[1.3fr_1fr]">
        <Panel>
          <NominalPicker legend="Nominal token" options={NOMINALS} value={amount}
            onChange={(value) => { setChosen(value); key.current = '' }} />
        </Panel>
        <Panel>
          <h2 className="font-semibold">{meter.properties ? `${meter.properties.name} · ` : ''}{meter.label}</h2>
          <p className="mt-1 text-xs text-muted-foreground"><span className="font-mono">{meter.idpel}</span> · {meter.power_va} VA<br />a.n. {meter.customer_name}</p>
          <dl className="mt-3">
            <Row label="Nominal token">{rupiah(amount)}</Row>
            <Row label="Biaya admin">{rupiah(ADMIN_FEE)}</Row>
            <Row label="Total bayar"><span className="text-lg text-primary">{rupiah(total)}</span></Row>
          </dl>
          <div className="mt-3 grid gap-3">
            {overBudget && (
              <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
                Pembelian ini melewati anggaran {rupiah(meter.monthly_budget!)} bulan ini (terpakai {rupiah(meter.spent)}).
              </p>
            )}
            <ErrorNote>{error}</ErrorNote>
            <Button onClick={buy} disabled={busy}>{busy ? 'Menyiapkan tagihan…' : 'Lanjut ke pembayaran'}</Button>
          </div>
        </Panel>
      </div>
    </div>
  )
}
