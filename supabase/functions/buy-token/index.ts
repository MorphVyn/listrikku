import { withSupabase } from 'npm:@supabase/server@1.10.0'
import { SIMULATED } from '../_shared/ppob.ts'
import { ADMIN_FEE, NOMINALS } from '../_shared/pricing.ts'
import { createSession } from '../_shared/xendit.ts'

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const fail = (error: string, status: number) => Response.json({ error }, { status })

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const { meter_id, amount, idempotency_key } = await req.json().catch(() => ({}))
    if (!UUID.test(meter_id) || !UUID.test(idempotency_key) || !NOMINALS.includes(amount)) {
      return fail('Meter atau nominal tidak valid.', 400)
    }
    // Lewat RLS: meter milik orang lain tidak akan ketemu.
    const { data: meter } = await ctx.supabase.from('meters')
      .select('label, idpel').eq('id', meter_id).maybeSingle().throwOnError()
    if (!meter) return fail('Meter tidak ditemukan.', 404)

    const { data: tx, error } = await ctx.supabaseAdmin.from('transactions')
      .insert({ meter_id, amount, fee: ADMIN_FEE, idempotency_key, simulated: SIMULATED })
      .select('id').single()
    if (error?.code === '23505') {
      // Klik ganda: kembalikan transaksi yang sama, jangan buat tagihan baru.
      const { data: existing } = await ctx.supabase.from('transactions')
        .select('id').eq('idempotency_key', idempotency_key).maybeSingle().throwOnError()
      return existing ? Response.json(existing) : fail('Kunci pembelian sudah dipakai.', 409)
    }
    if (error) throw error

    try {
      const session = await createSession(tx.id, amount + ADMIN_FEE, `Token listrik ${meter.label} (${meter.idpel})`)
      await ctx.supabaseAdmin.from('transactions').update(session).eq('id', tx.id).throwOnError()
    } catch (cause) {
      console.error('Gagal membuat sesi pembayaran', tx.id, cause)
      await ctx.supabaseAdmin.from('transactions')
        .update({ status: 'gagal', fail_reason: 'Tautan pembayaran gagal dibuat' }).eq('id', tx.id)
      return fail('Tautan pembayaran gagal dibuat. Anda belum ditagih; silakan coba lagi.', 502)
    }
    return Response.json(tx, { status: 201 })
  }),
}
