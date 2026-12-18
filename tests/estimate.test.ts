import assert from 'node:assert/strict'
import { test } from 'node:test'
import { estimateRemaining, reminderDue } from '../lib/estimate.ts'
import { toCsv } from '../lib/csv.ts'

const now = Date.parse('2026-12-17T00:00:00Z')
const ago = (days: number) => new Date(now - days * 86_400_000).toISOString()

test('kosong jika data belum cukup', () => {
  assert.equal(estimateRemaining([], [], now), null)
  assert.equal(estimateRemaining([{ kwh: 20, at: ago(1) }], [], now), null)
  assert.equal(estimateRemaining([], [{ kwh: 60, at: ago(9) }, { kwh: 60, at: ago(1) }], now), null)
  // Dua angka di hari yang sama, dan angka yang naik tanpa pembelian, tidak bisa dipakai.
  assert.equal(estimateRemaining([{ kwh: 20, at: ago(1) }, { kwh: 19, at: ago(0.9) }], [], now), null)
  assert.equal(estimateRemaining([{ kwh: 20, at: ago(5) }, { kwh: 30, at: ago(1) }], [], now), null)
})

test('dari angka meter, termasuk token yang diisi di antaranya', () => {
  const readings = [{ kwh: 50, at: ago(2) }, { kwh: 20, at: ago(12) }]
  assert.deepEqual(estimateRemaining(readings, [{ kwh: 80, at: ago(6) }], now), { kwh: 40, daysLeft: 8 })
  assert.deepEqual(
    estimateRemaining(readings, [{ kwh: 80, at: ago(6) }, { kwh: 60, at: ago(1) }], now),
    { kwh: 100, daysLeft: 20 },
  )
})

test('dari riwayat beli, dan tidak pernah di bawah nol', () => {
  const fills = [{ kwh: 60, at: ago(22) }, { kwh: 60, at: ago(12) }, { kwh: 60, at: ago(2) }]
  assert.deepEqual(estimateRemaining([], fills, now), { kwh: 48, daysLeft: 8 })
  assert.deepEqual(estimateRemaining([], fills, now + 60 * 86_400_000)?.kwh, 0)
})

test('pengingat', () => {
  assert.equal(reminderDue(14, ago(13), now), false)
  assert.equal(reminderDue(14, ago(14), now), true)
  assert.equal(reminderDue(14, null, now), true)
})

test('CSV: tanda kutip aman dan rumus spreadsheet dinetralkan', () => {
  assert.equal(toCsv([['a', 'b;"c"', '=1+1', 5, null]]), '\uFEFF"a";"b;""c""";"\'=1+1";"5";""')
})
