// shortcut: PPOB masih simulasi; ganti isi file ini saat penyedia sudah dipilih.
// Akhiran ID pelanggan menentukan hasil: 000 = tidak ditemukan, 001 = beli gagal,
// 002 = timeout saat beli lalu sukses saat dicek ulang.
export const SIMULATED = true

export type Customer = { customer_name: string; tariff: string; power_va: number }
export type PurchaseResult =
  | { state: 'sukses'; token: string; kwh: number }
  | { state: 'gagal'; reason: string }
  | { state: 'tidak_pasti' }

const NAMES = ['BUDI SANTOSO', 'RINA WIJAYA', 'DIMAS PRATAMA', 'SARI LESTARI', 'ANDI SAPUTRA']
const POWERS = [900, 1300, 2200, 3500]

export function inquire(idpel: string): Promise<Customer | null> {
  if (!/^\d{11,12}$/.test(idpel) || idpel.endsWith('000')) return Promise.resolve(null)
  const n = Number(idpel.slice(-4))
  return Promise.resolve({
    customer_name: NAMES[n % NAMES.length],
    tariff: 'R1M',
    power_va: POWERS[n % POWERS.length],
  })
}

export function purchase(ref: string, idpel: string, amount: number): Promise<PurchaseResult> {
  return idpel.endsWith('002') ? Promise.resolve({ state: 'tidak_pasti' }) : checkStatus(ref, idpel, amount)
}

export async function checkStatus(ref: string, idpel: string, amount: number): Promise<PurchaseResult> {
  if (idpel.endsWith('001')) return { state: 'gagal', reason: 'Penyedia token menolak pembelian' }
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ref)))
  const token = Array.from(hash.slice(0, 20), (byte) => byte % 10).join('')
  return { state: 'sukses', token, kwh: Math.round((amount / 1444.7) * 100) / 100 }
}
