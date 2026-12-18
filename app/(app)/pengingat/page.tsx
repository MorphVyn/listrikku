'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState, type FormEvent } from 'react'
import { ErrorNote, Loading } from '@/components/brand'
import { MeterStatus } from '@/components/status'
import { Field, NominalPicker, PageTitle, Panel } from '@/components/ui-bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { errorText, kwh, rupiah } from '@/lib/format'
import { useMeters, type Meter } from '@/lib/meters'
import { findOrCreateProperty } from '@/lib/properties'
import { supabase } from '@/lib/supabase'
import { NOMINALS } from '@/supabase/functions/_shared/pricing'

function Editor({ meter, properties, onSaved }: { meter: Meter; properties: string[]; onSaved: () => Promise<void> }) {
  const router = useRouter()
  const [amount, setAmount] = useState(meter.rule?.amount ?? 100_000)
  const [active, setActive] = useState(meter.rule?.active ?? false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await action()
      await onSaved()
      setMessage(done)
    } catch (cause) {
      setError(errorText(cause))
    }
    setBusy(false)
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void run(async () => {
      const property_id = await findOrCreateProperty(String(form.get('property')))
      await supabase.from('meters').update({
        label: String(form.get('label')).trim(), property_id, monthly_budget: Number(form.get('budget')) || null,
      }).eq('id', meter.id).throwOnError()
      await supabase.from('topup_rules')
        .upsert({ meter_id: meter.id, amount, active, interval_days: Number(form.get('interval')) }).throwOnError()
    }, 'Perubahan disimpan.')
  }

  function addReading(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const value = Number(new FormData(form).get('kwh'))
    void run(async () => {
      await supabase.from('meter_readings').insert({ meter_id: meter.id, kwh_remaining: value }).throwOnError()
      form.reset()
    }, 'Angka meter dicatat.')
  }

  async function remove() {
    if (!confirm(`Hapus meter ${meter.label}?`)) return
    setError('')
    const { error: failure } = await supabase.from('meters').delete().eq('id', meter.id)
    if (failure) {
      // 23503: masih punya transaksi; riwayat uang tidak boleh hilang.
      return setError(failure.code === '23503' ? 'Meter ini punya riwayat transaksi, jadi tidak bisa dihapus.' : failure.message)
    }
    router.replace('/pengingat')
    await onSaved()
  }

  return (
    <div className="grid gap-4">
      {(error || message) && (
        <div className="sticky top-2 z-10">
          <ErrorNote>{error}</ErrorNote>
          {message && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-900">{message}</p>}
        </div>
      )}
      <Panel>
        <form onSubmit={save} className="grid gap-5">
          <h2 className="text-lg font-semibold">{meter.label}</h2>
          <label className="flex items-center gap-3 py-1 text-sm font-medium">
            <input type="checkbox" className="size-5 accent-primary" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Ingatkan saya untuk beli token
          </label>
          <Field id="interval" label="Ingatkan setiap (hari)" hint="Dihitung sejak pembelian terakhir. Pengingat muncul di dasbor.">
            <Input id="interval" name="interval" type="number" min={1} max={365} required defaultValue={meter.rule?.interval_days ?? 14} />
          </Field>
          <NominalPicker legend="Nominal yang biasa dibeli" options={NOMINALS} value={amount} onChange={setAmount} />
          <Field id="budget" label="Anggaran per bulan (Rp)" hint="Kosongkan kalau tidak dibatasi. Anda diberi tahu saat terlewati.">
            <Input id="budget" name="budget" type="number" min={1} max={2_000_000_000} inputMode="numeric" defaultValue={meter.monthly_budget ?? ''} />
          </Field>
          <Field id="label" label="Label meter">
            <Input id="label" name="label" required maxLength={80} pattern=".*\S.*" defaultValue={meter.label} />
          </Field>
          <Field id="property" label="Properti" hint="Pilih yang sudah ada, atau ketik nama baru.">
            <Input id="property" name="property" maxLength={80} list="properties" defaultValue={meter.properties?.name ?? ''} />
            <datalist id="properties">{properties.map((name) => <option key={name} value={name} />)}</datalist>
          </Field>
          <Button type="submit" disabled={busy}>Simpan perubahan</Button>
        </form>
      </Panel>
      <Panel>
        <form onSubmit={addReading} className="grid gap-4">
          <h2 className="font-semibold">Catat angka meter</h2>
          <p className="text-sm text-muted-foreground">
            {meter.estimate ? `Perkiraan sisa sekarang ± ${kwh(meter.estimate.kwh)}.` : 'Catat dua kali dengan jarak minimal satu hari, supaya perkiraan sisa bisa dihitung.'}
          </p>
          <Field id="kwh" label="Sisa kWh di layar meter">
            <Input id="kwh" name="kwh" type="number" min={0} max={99_999_999} step="0.01" inputMode="decimal" required />
          </Field>
          <Button type="submit" variant="outline" disabled={busy}>Catat</Button>
        </form>
      </Panel>
      <Button variant="destructive" onClick={remove} disabled={busy}>Hapus meter</Button>
    </div>
  )
}

function Reminders() {
  const { data: meters, error, reload } = useMeters()
  const router = useRouter()
  const selectedId = useSearchParams().get('meter')
  if (!meters) return error ? <ErrorNote>{error}</ErrorNote> : <Loading />
  const selected = meters.find((m) => m.id === selectedId) ?? meters[0]
  const properties = [...new Set(meters.flatMap((m) => m.properties?.name ?? []))]
  return (
    <>
      <PageTitle title="Pengingat & Anggaran">Atur jadwal beli dan batas belanja tiap meter.</PageTitle>
      <ErrorNote>{error}</ErrorNote>
      {!selected && <Panel className="text-center text-sm text-muted-foreground">Tambahkan meter dulu untuk memasang pengingat.</Panel>}
      {selected && (
        <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
          <Panel className="max-h-72 overflow-y-auto p-0 lg:max-h-none">
            <ul className="divide-y">
              {meters.map((meter) => (
                <li key={meter.id}>
                  <button type="button" aria-pressed={meter.id === selected.id} onClick={() => router.replace(`/pengingat?meter=${meter.id}`, { scroll: false })}
                    className="grid w-full gap-1 p-4 text-left text-sm hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset aria-pressed:bg-accent">
                    <span className="font-medium">{meter.properties ? `${meter.properties.name} · ` : ''}{meter.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {meter.rule?.active ? `Setiap ${meter.rule.interval_days} hari · ${rupiah(meter.rule.amount)}` : 'Pengingat mati'}
                      {meter.monthly_budget && ` · anggaran ${rupiah(meter.monthly_budget)}`}
                    </span>
                    <MeterStatus meter={meter} />
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
          <Editor key={selected.id} meter={selected} properties={properties} onSaved={reload} />
        </div>
      )}
    </>
  )
}

export default function RemindersPage() {
  return <Suspense fallback={<Loading />}><Reminders /></Suspense>
}
