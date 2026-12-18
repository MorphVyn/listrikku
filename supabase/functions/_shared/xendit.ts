import { SIMULATED } from './ppob.ts'

async function call(path: string, body: unknown, headers: Record<string, string> = {}) {
  const key = Deno.env.get('XENDIT_SECRET_KEY')
  if (!key || key.includes('GANTI_')) throw new Error('XENDIT_SECRET_KEY belum diisi')
  // Jangan pernah menerima uang sungguhan untuk token simulasi.
  if (SIMULATED && !key.startsWith('xnd_development_')) {
    throw new Error('PPOB masih simulasi: hanya kunci Xendit xnd_development_ yang diterima')
  }
  const res = await fetch((Deno.env.get('XENDIT_BASE_URL') || 'https://api.xendit.co') + path, {
    method: 'POST',
    headers: { Authorization: `Basic ${btoa(key + ':')}`, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`Xendit ${path} ${res.status}: ${data.error_code ?? ''} ${data.message ?? ''}`)
  return data
}

export async function createSession(txId: string, total: number, description: string) {
  const appUrl = Deno.env.get('APP_URL') ?? ''
  const data = await call('/sessions', {
    reference_id: txId,
    session_type: 'PAY',
    mode: 'PAYMENT_LINK',
    amount: total,
    currency: 'IDR',
    country: 'ID',
    locale: 'id',
    description,
    expires_at: new Date(Date.now() + 60 * 60_000).toISOString(),
    // Xendit hanya menerima URL kembali berupa HTTPS.
    ...(appUrl.startsWith('https://') && {
      success_return_url: `${appUrl}/transaksi/${txId}`,
      cancel_return_url: `${appUrl}/transaksi/${txId}`,
    }),
  })
  return {
    payment_ref: data.payment_session_id as string,
    payment_url: data.payment_link_url as string,
    payment_expires_at: data.expires_at as string,
  }
}

export async function refundPayment(refundRef: string, paymentId: string): Promise<string> {
  const data = await call(
    '/v3/refunds',
    { reference_id: refundRef, payment_id: paymentId, reason: 'CANCELLATION' },
    { 'api-version': '2024-11-11' },
  )
  return data.status
}
