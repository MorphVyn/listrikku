// Butuh: `npm run supabase:start` dan `npm run functions:test` sudah berjalan.
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { after, before, test } from 'node:test'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const env = Object.fromEntries(
  execSync('npx supabase status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    .split('\n').flatMap((line) => {
      const match = line.match(/^(\w+)="?(.*?)"?\r?$/)
      return match ? [[match[1], match[2]]] : []
    }),
)
const options = { auth: { persistSession: false } }
const admin = createClient(env.API_URL, env.SECRET_KEY, options)

const sessions = new Map<string, { id: string; amount: number }>() // per reference_id
const refunds: { reference_id: string; payment_id: string }[] = []
let xenditDown = false
const xendit = createServer(async (req, res) => {
  const body = JSON.parse(Buffer.concat(await req.toArray()).toString())
  const reply = (status: number, data: unknown) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data))
  if (xenditDown) return reply(500, { error_code: 'SERVER_ERROR' })
  if (req.url === '/sessions') {
    const id = `ps-${randomUUID().replaceAll('-', '').slice(0, 24)}`
    sessions.set(body.reference_id, { id, amount: body.amount })
    return reply(201, { payment_session_id: id, payment_link_url: `https://checkout.test/${id}`, expires_at: body.expires_at })
  }
  refunds.push(body)
  reply(200, { status: 'SUCCEEDED' })
})

async function newUser() {
  const client = createClient(env.API_URL, env.PUBLISHABLE_KEY, options)
  const { data, error } = await client.auth.signUp({ email: `${randomUUID()}@contoh.test`, password: randomUUID() })
  assert.ifError(error)
  return { client, id: data.user!.id }
}

async function addMeter(client: SupabaseClient, suffix: string) {
  const idpel = `${Math.floor(Math.random() * 9e7) + 1e7}1${suffix}`
  const { data, error } = await client.functions.invoke('meters', { body: { idpel, label: 'Kamar' } })
  assert.ifError(error)
  return data.id as string
}

const buy = (client: SupabaseClient, meter_id: string, idempotency_key = randomUUID() as string) =>
  client.functions.invoke('buy-token', { body: { meter_id, amount: 100_000, idempotency_key } })

const webhook = (txId: string, { event = 'payment_session.completed', token = 'token-webhook-tes', amount = 0 } = {}) =>
  fetch(`${env.API_URL}/functions/v1/xendit-webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-callback-token': token },
    body: JSON.stringify({
      event,
      data: {
        payment_session_id: sessions.get(txId)!.id, reference_id: txId, currency: 'IDR', payment_id: `py-${txId}`,
        status: event.endsWith('completed') ? 'COMPLETED' : 'EXPIRED', amount: amount || sessions.get(txId)!.amount,
      },
    }),
  })

const reconcile = (key: string) =>
  fetch(`${env.API_URL}/functions/v1/reconcile`, { method: 'POST', headers: { apikey: key } })

const getTx = async (id: string) =>
  (await admin.from('transactions').select('*').eq('id', id).single().throwOnError()).data

async function waitFor(id: string, status: string) {
  for (let i = 0; i < 40; i++) {
    const tx = await getTx(id)
    if (tx.status === status) return tx
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  assert.fail(`Transaksi tidak menjadi ${status}; sekarang ${(await getTx(id)).status}`)
}

before(() => new Promise<void>((resolve) => xendit.listen(4010, resolve)))
after(() => { xendit.closeAllConnections(); xendit.close() })

test('RLS: pengguna B tidak bisa membaca atau mengubah data pengguna A', async () => {
  const [a, b] = [await newUser(), await newUser()]
  const meterId = await addMeter(a.client, '004')
  const { data: property } = await a.client.from('properties').insert({ name: 'Kos A' }).select().single().throwOnError()
  await a.client.from('topup_rules').insert({ meter_id: meterId, amount: 100_000, interval_days: 14 }).throwOnError()
  await a.client.from('meter_readings').insert({ meter_id: meterId, kwh_remaining: 10 }).throwOnError()
  const { data: tx } = await buy(a.client, meterId)

  for (const table of ['profiles', 'properties', 'meters', 'topup_rules', 'meter_readings', 'transactions']) {
    const own = await a.client.from(table).select().throwOnError()
    assert.equal(own.data.length, 1, `A harus melihat datanya di ${table}`)
    const other = await b.client.from(table).select().throwOnError()
    assert.equal(other.data.filter((row) => row.id !== b.id).length, 0, `B tidak boleh melihat ${table}`)
  }
  assert.equal((await b.client.from('meters').update({ label: 'x' }).eq('id', meterId).select()).data?.length, 0)
  assert.equal((await b.client.from('meters').delete().eq('id', meterId).select()).data?.length, 0)
  assert.ok((await b.client.from('topup_rules').insert({ meter_id: meterId, amount: 1, interval_days: 1 })).error)
  assert.ok((await b.client.from('meter_readings').insert({ meter_id: meterId, kwh_remaining: 1 })).error)
  assert.ok((await buy(b.client, meterId)).error, 'B tidak boleh membeli untuk meter A')

  const bMeter = await addMeter(b.client, '005')
  assert.ok((await b.client.from('meters').update({ property_id: property.id }).eq('id', bMeter)).error)

  // Pemilik pun tidak boleh memalsukan status, token, atau data hasil validasi.
  assert.ok((await a.client.from('transactions').update({ status: 'sukses' }).eq('id', tx.id)).error)
  assert.ok((await a.client.from('transactions').insert({ meter_id: meterId, amount: 1, fee: 0, idempotency_key: randomUUID() })).error)
  assert.ok((await a.client.from('meters').update({ customer_name: 'x' }).eq('id', meterId)).error)
  assert.ok((await a.client.from('webhook_events').select()).error)

  const anon = createClient(env.API_URL, env.PUBLISHABLE_KEY, options)
  assert.ok((await anon.from('transactions').select()).error)
})

test('ID pelanggan salah ditolak; pengecekan tidak menyimpan apa pun', async () => {
  const { client } = await newUser()
  for (const idpel of ['123', '53829104700a', '53829104000']) {
    assert.ok((await client.functions.invoke('meters', { body: { idpel } })).error)
  }
  const { data } = await client.functions.invoke('meters', { body: { idpel: '538291047211' } })
  assert.ok(data.customer_name)
  assert.equal((await client.from('meters').select()).data?.length, 0)
})

test('klik ganda dan webhook ganda hanya membeli satu token', async () => {
  const { client } = await newUser()
  const key = randomUUID()
  const meterId = await addMeter(client, '004')
  const clicks = await Promise.all([1, 2, 3].map(() => buy(client, meterId, key)))
  assert.equal(new Set(clicks.map((click) => click.data.id)).size, 1)
  const id = clicks[0].data.id

  assert.equal((await webhook(id, { token: 'salah' })).status, 401)
  assert.equal((await webhook(id, { amount: 1 })).status, 422)
  assert.equal((await getTx(id)).status, 'menunggu_bayar')

  const replies = await Promise.all([1, 2, 3, 4].map(() => webhook(id)))
  assert.ok(replies.every((reply) => reply.status === 200))
  const first = await waitFor(id, 'sukses')
  assert.match(first.token_code, /^\d{20}$/)

  await webhook(id)
  await webhook(id, { event: 'payment_session.expired' })
  await reconcile(env.SECRET_KEY)
  assert.deepEqual(await getTx(id), first)

  await client.from('transactions').update({ filled_at: new Date().toISOString() }).eq('id', id).throwOnError()
  assert.ok((await getTx(id)).filled_at)
})

test('pembelian gagal setelah dibayar: refund diminta tepat satu kali', async () => {
  const { client } = await newUser()
  const { data } = await buy(client, await addMeter(client, '001'))
  await Promise.all([webhook(data.id), webhook(data.id)])
  const tx = await waitFor(data.id, 'refund')
  assert.ok(tx.fail_reason)
  await reconcile(env.SECRET_KEY)
  assert.equal(refunds.filter((refund) => refund.payment_id === `py-${data.id}`).length, 1)
})

test('timeout PPOB: tetap diproses, lalu selesai lewat pengecekan ulang', async () => {
  const { client } = await newUser()
  const { data } = await buy(client, await addMeter(client, '002'))
  await webhook(data.id)
  await waitFor(data.id, 'diproses')
  const twoMinutesAgo = new Date(Date.now() - 120_000).toISOString()
  await admin.from('transactions').update({ processed_at: twoMinutesAgo }).eq('id', data.id).throwOnError()

  assert.equal((await reconcile(env.PUBLISHABLE_KEY)).status, 401)
  assert.equal((await reconcile(env.SECRET_KEY)).status, 200)
  assert.match((await waitFor(data.id, 'sukses')).token_code, /^\d{20}$/)
})

test('tautan kedaluwarsa menjadi gagal; pembayaran yang telat tetap dilayani', async () => {
  const { client } = await newUser()
  const { data } = await buy(client, await addMeter(client, '004'))
  await webhook(data.id, { event: 'payment_session.expired' })
  assert.equal((await getTx(data.id)).status, 'gagal')
  await webhook(data.id)
  await waitFor(data.id, 'sukses')
})

test('Xendit mati: pembelian gagal dengan jelas dan tidak menggantung', async () => {
  const { client } = await newUser()
  const meterId = await addMeter(client, '004')
  xenditDown = true
  try {
    assert.ok((await buy(client, meterId)).error)
  } finally {
    xenditDown = false
  }
  const { data } = await client.from('transactions').select('status, fail_reason').single().throwOnError()
  assert.equal(data.status, 'gagal')
  assert.ok(data.fail_reason)
})
