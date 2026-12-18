'use client'
import { CircleCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { ErrorNote } from '@/components/brand'
import { Field, PageTitle, Panel } from '@/components/ui-bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { errorText } from '@/lib/format'
import { findOrCreateProperty, listProperties } from '@/lib/properties'
import { callFunction } from '@/lib/supabase'

type Customer = { customer_name: string; tariff: string; power_va: number }

export default function AddMeterPage() {
  const router = useRouter()
  const [idpel, setIdpel] = useState('')
  const [customer, setCustomer] = useState<Customer>()
  const [label, setLabel] = useState('')
  const [property, setProperty] = useState('')
  const [properties, setProperties] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { listProperties().then(setProperties, () => {}) }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (!customer) {
        setCustomer(await callFunction<Customer>('meters', { idpel }))
      } else {
        const property_id = await findOrCreateProperty(property)
        await callFunction('meters', { idpel, label, property_id })
        router.push('/dasbor')
        return
      }
    } catch (cause) {
      setError(errorText(cause))
    }
    setBusy(false)
  }

  return (
    <div className="mx-auto grid w-full max-w-xl gap-6">
      <PageTitle title="Tambah meter">Cocokkan dulu nama pelanggannya, supaya token tidak salah kirim.</PageTitle>
      <Panel>
        <form onSubmit={submit} className="grid gap-5">
          <Field id="idpel" label="ID pelanggan / nomor meter" hint="11–12 digit, tertera di kartu atau layar meter.">
            <Input id="idpel" inputMode="numeric" autoComplete="off" required pattern="[0-9]{11,12}" maxLength={12} className="font-mono"
              title="11–12 digit angka" value={idpel} readOnly={busy}
              onChange={(e) => { setIdpel(e.target.value.replace(/\D/g, '')); setCustomer(undefined) }} />
          </Field>
          {customer && (
            <>
              <div role="status" className="flex gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-900">
                <CircleCheck className="size-5 shrink-0" aria-hidden />
                <p>Terdaftar atas nama <strong>{customer.customer_name}</strong><br />{customer.tariff} / {customer.power_va} VA</p>
              </div>
              <Field id="label" label="Label meter">
                <Input id="label" required maxLength={80} placeholder="Kamar 3" autoFocus value={label} onChange={(e) => setLabel(e.target.value)} />
              </Field>
              <Field id="property" label="Properti (opsional)" hint="Pilih yang sudah ada, atau ketik nama baru.">
                <Input id="property" maxLength={80} list="properties" placeholder="Kos Melati" value={property} onChange={(e) => setProperty(e.target.value)} />
                <datalist id="properties">{properties.map((name) => <option key={name} value={name} />)}</datalist>
              </Field>
            </>
          )}
          <ErrorNote>{error}</ErrorNote>
          <Button type="submit" disabled={busy}>{busy ? 'Sebentar…' : customer ? 'Nama sudah benar, simpan' : 'Cek ID pelanggan'}</Button>
        </form>
      </Panel>
    </div>
  )
}
