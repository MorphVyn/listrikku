# ListrikKu

PWA untuk mengurus token listrik prabayar di banyak meter. **Bukan aplikasi resmi PLN.**
Rancangan: `docs/superpowers/specs/2026-12-17-listrikku-mvp-design.md`.

Pembayaran memakai sandbox Xendit. PPOB masih simulasi (`supabase/functions/_shared/ppob.ts`), jadi token tidak bisa dipakai di meter sungguhan.

## Menjalankan di komputer sendiri

Butuh Node 22.18+ dan Docker Desktop.

1. `npm install`, lalu `npm run supabase:start`.
2. Salin `.env.example` ke `.env.local`; isi publishable key dari `npx supabase status`.
3. Salin `supabase/functions/.env.example` ke `supabase/functions/.env`; ganti kedua placeholder `GANTI_...` dengan secret key **test** dan token webhook dari dashboard Xendit.
4. `npm run functions` di satu terminal, `npm run dev` di terminal lain, lalu buka http://localhost:3100.

Xendit tidak bisa mengirim webhook ke `localhost`, dan status "dibayar" hanya berasal dari webhook. Untuk mencoba pembayaran sandbox sampai tuntas, pasang dulu ke cloud atau gunakan tunnel HTTPS.

## Tes

- `npm test`: perhitungan perkiraan, pengingat, dan CSV.
- `npm run test:api`: RLS, klik ganda, webhook ganda, refund, dan timeout. Jalankan `npm run functions:test` dulu di terminal lain; Xendit diganti server palsu.

ID pelanggan simulasi: akhiran `000` tidak ditemukan, `001` pembelian gagal, `002` timeout lalu sukses, selain itu sukses.

## Memasang ke Supabase cloud

1. `npx supabase login`, lalu `npx supabase link --project-ref <ref>`.
2. `npx supabase db push --remote`
3. `npx supabase secrets set --env-file supabase/functions/.env`
4. `npx supabase functions deploy`
5. Di dashboard Supabase, Authentication: isi Site URL dan redirect URL dengan alamat aplikasi.
6. Di SQL Editor, aktifkan rekonsiliasi:
   ```sql
   select vault.create_secret('https://<ref>.supabase.co', 'project_url');
   select vault.create_secret('<secret key>', 'secret_key');
   ```
7. Di dashboard Xendit mode Test, arahkan webhook Payment Session ke `https://<ref>.supabase.co/functions/v1/xendit-webhook`.