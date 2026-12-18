import { withSupabase } from 'npm:@supabase/server@1.10.0'
import { fulfill } from '../_shared/orders.ts'

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void }

const digest = async (text: string) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))

async function validToken(received: string | null) {
  const expected = Deno.env.get('XENDIT_CALLBACK_TOKEN')
  // Placeholder dari .env.example diketahui umum, jadi tidak boleh berlaku sebagai token.
  if (!expected || expected.includes('GANTI_') || !received) return false
  const [a, b] = await Promise.all([digest(received), digest(expected)])
  return a.reduce((diff, byte, i) => diff | (byte ^ b[i]), 0) === 0
}

// Satu-satunya jalan menuju status "dibayar".
export default {
  fetch: withSupabase({ auth: 'none' }, async (req, ctx) => {
    if (!(await validToken(req.headers.get('x-callback-token')))) {
      return Response.json({ error: 'Token webhook tidak valid' }, { status: 401 })
    }
    const payload = await req.json().catch(() => null)
    const session = payload?.data
    if (!String(payload?.event).startsWith('payment_session.') || !session?.payment_session_id) {
      return Response.json({ ignored: true })
    }

    const admin = ctx.supabaseAdmin
    await admin.from('webhook_events').upsert(
      { provider: 'xendit', event_id: `${payload.event}:${session.payment_session_id}`, payload },
      { onConflict: 'provider,event_id', ignoreDuplicates: true },
    ).throwOnError()

    // Event ganda tetap diteruskan: kiriman pertama mungkin mati di tengah jalan, dan semua langkah aman diulang.
    const { data: tx } = await admin.from('transactions')
      .select('id, amount, fee').eq('payment_ref', session.payment_session_id).maybeSingle().throwOnError()
    if (!tx) return Response.json({ ignored: true })

    if (payload.event === 'payment_session.expired') {
      await admin.from('transactions')
        .update({ status: 'gagal', fail_reason: 'Waktu pembayaran habis' })
        .eq('id', tx.id).eq('status', 'menunggu_bayar').throwOnError()
      return Response.json({ ok: true })
    }
    if (payload.event !== 'payment_session.completed') return Response.json({ ignored: true })

    if (session.status !== 'COMPLETED' || session.currency !== 'IDR' || session.amount !== tx.amount + tx.fee) {
      console.error('Pembayaran tidak cocok dengan transaksi', tx.id, session.payment_session_id)
      return Response.json({ error: 'Pembayaran tidak cocok' }, { status: 422 })
    }
    await admin.from('transactions')
      .update({
        status: 'dibayar', paid_at: new Date().toISOString(), payment_id: session.payment_id, fail_reason: null,
      })
      .eq('id', tx.id).is('paid_at', null).in('status', ['menunggu_bayar', 'gagal']).throwOnError()

    // Balas cepat ke Xendit; kalau proses ini terputus, reconcile yang melanjutkan.
    EdgeRuntime.waitUntil(fulfill(admin, tx.id).catch((error) => console.error('fulfill', tx.id, error)))
    return Response.json({ ok: true })
  }),
}
