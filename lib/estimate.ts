const DAY = 86_400_000

export type Point = { kwh: number; at: string }
export type Estimate = { kwh: number; daysLeft: number }

/**
 * Perkiraan sisa kWh dari angka meter yang dicatat pengguna dan riwayat isi token.
 * Mengembalikan null kalau data belum cukup.
 */
export function estimateRemaining(readings: Point[], fills: Point[], now = Date.now()): Estimate | null {
  const parse = (points: Point[]) =>
    points.map((p) => ({ kwh: p.kwh, at: Date.parse(p.at) }))
      .filter((p) => p.at <= now && p.at > now - 90 * DAY)
      .sort((a, b) => a.at - b.at)
  const r = parse(readings)
  const f = parse(fills)
  const filled = (from: number, to: number) =>
    f.filter((p) => p.at > from && p.at <= to).reduce((sum, p) => sum + p.kwh, 0)

  const last = r.at(-1)
  let perDay = 0
  if (last && last.at - r[0].at >= DAY) {
    perDay = (r[0].kwh + filled(r[0].at, last.at) - last.kwh) / ((last.at - r[0].at) / DAY)
  } else if (f.length >= 3 && f.at(-1)!.at - f[0].at >= DAY) {
    // Anggapan: isi sebelumnya sudah habis terpakai saat token berikutnya dibeli.
    perDay = f.slice(0, -1).reduce((sum, p) => sum + p.kwh, 0) / ((f.at(-1)!.at - f[0].at) / DAY)
  }
  if (perDay <= 0) return null

  const base = last ?? f.at(-1)!
  const start = last ? last.kwh + filled(last.at, now) : base.kwh
  const remaining = Math.max(0, start - perDay * ((now - base.at) / DAY))
  return { kwh: remaining, daysLeft: remaining / perDay }
}

/** Pengingat jatuh tempo: sudah lewat `intervalDays` sejak pembelian terakhir, atau belum pernah beli. */
export const reminderDue = (intervalDays: number, lastPurchase: string | null, now = Date.now()) =>
  !lastPurchase || Date.parse(lastPurchase) + intervalDays * DAY <= now
