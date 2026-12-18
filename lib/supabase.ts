import { createClient, FunctionsHttpError } from '@supabase/supabase-js'
import type { Database } from './database.types'

export const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
)

/** Pesan dari server (aman ditampilkan), dan apakah server benar-benar menjawab. */
export class ServerError extends Error {}

export async function callFunction<T>(name: string, body: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body })
  if (error instanceof FunctionsHttpError) {
    const reply = await (error.context as Response).json().catch(() => null)
    throw new ServerError(reply?.error ?? 'Terjadi kesalahan di server. Coba lagi.')
  }
  if (error) throw new Error('Tidak bisa terhubung ke server. Periksa koneksi Anda, lalu coba lagi.')
  return data as T
}
