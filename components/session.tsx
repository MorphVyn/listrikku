'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { Loading } from '@/components/brand'
import { supabase } from '@/lib/supabase'

/** Hanya soal navigasi; pengaman datanya adalah RLS di database. */
export function RequireSession({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setReady(Boolean(session))
      if (!session) router.replace(`/masuk?lanjut=${encodeURIComponent(location.pathname)}`)
    })
    return () => data.subscription.unsubscribe()
  }, [router])
  return ready ? children : <Loading />
}
