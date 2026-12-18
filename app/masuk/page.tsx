'use client'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState, type FormEvent } from 'react'
import { Disclaimer, ErrorNote, Loading, Logo } from '@/components/brand'
import { Field, Panel } from '@/components/ui-bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { errorText } from '@/lib/format'
import { supabase } from '@/lib/supabase'

const TITLES = { masuk: 'Masuk ke ListrikKu', daftar: 'Buat akun ListrikKu', lupa: 'Atur ulang sandi' }
const SUBMIT = { masuk: 'Masuk', daftar: 'Daftar', lupa: 'Kirim tautan' }
const ERRORS: Record<string, string> = {
  invalid_credentials: 'Email atau sandi salah.',
  user_already_exists: 'Email ini sudah terdaftar. Silakan masuk.',
  email_not_confirmed: 'Email belum dikonfirmasi. Buka tautan yang kami kirim.',
  weak_password: 'Sandi terlalu lemah. Pakai minimal 8 karakter.',
  over_email_send_rate_limit: 'Terlalu banyak email dikirim. Coba lagi nanti.',
  over_request_rate_limit: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.',
}

function AuthForm() {
  const router = useRouter()
  const params = useSearchParams()
  const [mode, setMode] = useState<keyof typeof TITLES>(params.has('daftar') ? 'daftar' : 'masuk')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const next = params.get('lanjut') ?? ''

  function switchTo(value: keyof typeof TITLES) {
    setMode(value)
    setError('')
    setMessage('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email'))
    const password = String(form.get('password'))
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (mode === 'lupa') {
        const result = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/atur-sandi` })
        if (result.error) throw result.error
        setMessage('Kalau email itu terdaftar, tautan untuk mengatur ulang sandi sudah dikirim.')
      } else {
        const result = mode === 'masuk'
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({ email, password, options: { data: { name: form.get('name') }, emailRedirectTo: `${location.origin}/dasbor` } })
        if (result.error) throw result.error
        // Hanya alamat di dalam aplikasi ini; cegah pengalihan ke situs lain.
        if (result.data.session) return router.replace(/^\/[^/\\]/.test(next) ? next : '/dasbor')
        setMessage('Cek email Anda dan buka tautan konfirmasinya.')
      }
    } catch (cause) {
      setError(ERRORS[(cause as { code?: string }).code ?? ''] ?? errorText(cause))
    }
    setBusy(false)
  }

  return (
    <Panel className="grid gap-5">
      <h1 className="text-center text-xl font-semibold">{TITLES[mode]}</h1>
      <form onSubmit={submit} className="grid gap-4">
        {mode === 'daftar' && <Field id="name" label="Nama"><Input id="name" name="name" autoComplete="name" required maxLength={80} /></Field>}
        <Field id="email" label="Email"><Input id="email" name="email" type="email" autoComplete="email" required /></Field>
        {mode !== 'lupa' && (
          <Field id="password" label="Sandi" hint={mode === 'daftar' ? 'Minimal 8 karakter.' : undefined}>
            <Input id="password" name="password" type="password" required minLength={mode === 'daftar' ? 8 : undefined}
              autoComplete={mode === 'daftar' ? 'new-password' : 'current-password'} />
          </Field>
        )}
        <ErrorNote>{error}</ErrorNote>
        {message && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-900">{message}</p>}
        <Button type="submit" disabled={busy}>{busy ? 'Sebentar…' : SUBMIT[mode]}</Button>
      </form>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <button type="button" className="py-2 font-medium text-primary" onClick={() => switchTo(mode === 'masuk' ? 'daftar' : 'masuk')}>
          {mode === 'masuk' ? 'Buat akun baru' : 'Kembali ke halaman masuk'}
        </button>
        {mode === 'masuk' && <button type="button" className="py-2 text-muted-foreground" onClick={() => switchTo('lupa')}>Lupa sandi?</button>}
      </div>
    </Panel>
  )
}

export default function LoginPage() {
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-md content-center gap-6 p-4">
      <Link href="/" className="justify-self-center"><Logo /></Link>
      <Suspense fallback={<Loading />}><AuthForm /></Suspense>
      <div className="text-center"><Disclaimer /></div>
    </main>
  )
}
