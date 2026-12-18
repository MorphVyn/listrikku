import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.120.1'
import { checkStatus, purchase, type PurchaseResult } from './ppob.ts'
import { refundPayment } from './xendit.ts'

// deno-lint-ignore no-explicit-any
type Admin = SupabaseClient<any, any, any>
type Order = { id: string; provider_ref: string; amount: number; meters: { idpel: string } }
const ORDER = 'id, provider_ref, amount, meters(idpel)'

/** Membeli token untuk transaksi yang sudah dibayar. Aman dipanggil berkali-kali. */
export async function fulfill(admin: Admin, id: string) {
  // UPDATE bersyarat ini kuncinya: hanya satu pemanggil yang bisa memindahkan dibayar -> diproses.
  const { data: order } = await admin
    .from('transactions')
    .update({ status: 'diproses', provider_ref: `LK-${id}`, processed_at: new Date().toISOString() })
    .eq('id', id).eq('status', 'dibayar')
    .select(ORDER).maybeSingle<Order>().throwOnError()
  if (order) await settle(admin, order, await safely(purchase, order))
}

/** Menanyakan hasil pembelian yang belum pasti. Tidak pernah membeli ulang. */
export async function recheck(admin: Admin, order: Order) {
  await settle(admin, order, await safely(checkStatus, order))
}

async function safely(fn: typeof purchase, order: Order): Promise<PurchaseResult> {
  try {
    return await fn(order.provider_ref, order.meters.idpel, order.amount)
  } catch (error) {
    console.error('PPOB tidak pasti', order.id, error)
    return { state: 'tidak_pasti' }
  }
}

async function settle(admin: Admin, order: Order, result: PurchaseResult) {
  if (result.state === 'tidak_pasti') return
  const completed_at = new Date().toISOString()
  const values = result.state === 'sukses'
    ? { status: 'sukses', token_code: result.token, kwh: result.kwh, completed_at }
    : { status: 'gagal', fail_reason: result.reason, completed_at }
  await admin.from('transactions').update(values).eq('id', order.id).eq('status', 'diproses').throwOnError()
  if (result.state === 'gagal') await refund(admin, order.id)
}

/** Meminta refund paling banyak satu kali per transaksi. */
export async function refund(admin: Admin, id: string) {
  const refund_ref = `refund-${id}`
  const { data: tx } = await admin
    .from('transactions')
    .update({ refund_ref, refund_status: 'DIMINTA' })
    .eq('id', id).eq('status', 'gagal').not('paid_at', 'is', null).is('refund_ref', null)
    .select('payment_id').maybeSingle().throwOnError()
  if (!tx) return

  let refund_status = 'MANUAL'
  try {
    const status = await refundPayment(refund_ref, tx.payment_id)
    if (status !== 'FAILED') refund_status = status
  } catch (error) {
    // Misalnya kanal VA yang tidak mendukung refund lewat API.
    console.error('Refund perlu ditangani manual', id, error)
  }
  // shortcut: status PENDING tidak diperbarui otomatis; tambah webhook refund sebelum memakai uang sungguhan.
  await admin.from('transactions')
    .update({ refund_status, ...(refund_status !== 'MANUAL' && { status: 'refund' }) })
    .eq('id', id).throwOnError()
}
