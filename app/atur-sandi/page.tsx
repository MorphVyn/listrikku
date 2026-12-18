'use client'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ErrorNote } from '@/components/brand'
import { RequireSession } from '@/components/session'
import { Field, Panel } from '@/components/ui-bits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { supabase } from '@/lib/supabase'

// Dibuka dari tautan email; supabase-js membuat sesi dari tautan itu.
export default function ResetPasswordPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const password = String(new FormData(event.currentTarget).get('password'))
    const result = await supabase.auth.updateUser({ password })
    if (result.error) {
      return setError(result.error.code === 'same_password' ? 'Pakai sandi yang berbeda dari sebelumnya.' : result.error.message)
    }
    router.replace('/dasbor')
  }
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-md content-center p-4">
      <RequireSession>
        <Panel>
          <form onSubmit={submit} className="grid gap-4">
            <h1 className="text-xl font-semibold">Buat sandi baru</h1>
            <Field id="password" label="Sandi baru" hint="Minimal 8 karakter.">
              <Input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" />
            </Field>
            <ErrorNote>{error}</ErrorNote>
            <Button type="submit">Simpan sandi</Button>
          </form>
        </Panel>
      </RequireSession>
    </main>
  )
}
