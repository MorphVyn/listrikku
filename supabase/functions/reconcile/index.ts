import { withSupabase } from 'npm:@supabase/server@1.10.0'
import { fulfill, recheck, refund } from '../_shared/orders.ts'

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

// Dipanggil Supabase Cron. Menyelesaikan transaksi yang terputus di tengah jalan.
export default {
  fetch: withSupabase({ auth: 'secret' }, async (_req, ctx) => {
    const admin = ctx.supabaseAdmin
    const table = () => admin.from('transactions')

    await table().update({ status: 'gagal', fail_reason: 'Tautan pembayaran gagal dibuat' })
      .eq('status', 'menunggu_bayar').is('payment_ref', null).lt('created_at', minutesAgo(10)).throwOnError()

    const [paid, uncertain, unrefunded] = await Promise.all([
      table().select('id').eq('status', 'dibayar').limit(50).throwOnError(),
      table().select('id, provider_ref, amount, meters(idpel)').eq('status', 'diproses')
        .lt('processed_at', minutesAgo(1)).order('processed_at').limit(50).throwOnError(),
      table().select('id').eq('status', 'gagal').not('paid_at', 'is', null).is('refund_ref', null).limit(50).throwOnError(),
    ])
    const jobs = [
      ...paid.data.map((tx) => fulfill(admin, tx.id)),
      // deno-lint-ignore no-explicit-any
      ...uncertain.data.map((tx) => recheck(admin, tx as any)),
      ...unrefunded.data.map((tx) => refund(admin, tx.id)),
    ]
    const results = await Promise.allSettled(jobs)
    const failed = results.filter((r) => r.status === 'rejected')
    failed.forEach((r) => console.error('reconcile', r.reason))
    return Response.json({ checked: jobs.length, failed: failed.length })
  }),
}
