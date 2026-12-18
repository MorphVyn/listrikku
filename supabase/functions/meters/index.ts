import { withSupabase } from 'npm:@supabase/server@1.10.0'
import { inquire } from '../_shared/ppob.ts'

const fail = (error: string, status: number) => Response.json({ error }, { status })

// Tanpa `label`: hanya mengecek ID. Dengan `label`: mengecek ulang lalu menyimpan.
export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const { idpel, label, property_id } = await req.json().catch(() => ({}))
    if (typeof idpel !== 'string' || !/^\d{11,12}$/.test(idpel)) {
      return fail('ID pelanggan harus 11–12 digit angka.', 400)
    }
    const customer = await inquire(idpel)
    if (!customer) return fail('ID pelanggan tidak ditemukan. Periksa lagi nomornya.', 404)
    if (label === undefined) return Response.json(customer)

    if (typeof label !== 'string' || !label.trim() || label.trim().length > 80) {
      return fail('Label meter harus diisi, maksimal 80 huruf.', 400)
    }
    const { data, error } = await ctx.supabaseAdmin.from('meters').insert({
      ...customer,
      idpel,
      label: label.trim(),
      property_id: property_id || null,
      owner_id: ctx.userClaims!.id,
    }).select('id').single()
    if (error?.code === '23505') return fail('Meter ini sudah ada di akun Anda.', 409)
    if (error?.code === '23503') return fail('Properti tidak ditemukan.', 400)
    if (error) throw error
    return Response.json(data, { status: 201 })
  }),
}
