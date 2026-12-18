import { Bell, Building2, CircleCheck, Receipt, Wallet } from 'lucide-react'
import Link from 'next/link'
import { Disclaimer, Logo, TestModeNotice } from '@/components/brand'
import { Panel } from '@/components/ui-bits'
import { buttonVariants } from '@/components/ui/button'

const FEATURES = [
  { icon: Building2, title: 'Semua kamar dalam satu dasbor', text: 'Kelompokkan meter per properti, beri label kamar, lalu beli token per meter.' },
  { icon: Bell, title: 'Diingatkan sebelum habis', text: 'Pasang jadwal beli. Perkiraan sisa dihitung dari riwayat dan angka meter yang Anda catat.' },
  { icon: Wallet, title: 'Anggaran per meter', text: 'Tentukan batas belanja bulanan dan lihat unit mana yang sudah melewatinya.' },
]
const STEPS = [
  ['Tambah meter', 'Masukkan ID pelanggan 11–12 digit dan cocokkan nama pelanggannya.'],
  ['Pilih nominal dan bayar', 'Total beserta biaya terlihat sebelum Anda membayar.'],
  ['Ketik token di meter', 'Salin token 20 digit, masukkan di keypad meter, lalu tandai sudah diisi.'],
]

export default function LandingPage() {
  return (
    <>
      <TestModeNotice />
      <header className="sticky top-0 z-10 border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 p-4">
          <Logo />
          <div className="flex gap-2">
            <Link href="/masuk" className={buttonVariants({ variant: 'outline', size: 'sm' })}>Masuk</Link>
            <Link href="/masuk?daftar" className={buttonVariants({ size: 'sm' })}>Daftar</Link>
          </div>
        </div>
      </header>
      <main>
        <section className="border-b bg-card">
          <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-14 md:grid-cols-[1.3fr_1fr] md:py-20">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">Token listrik semua kamar kos, rapi di satu tempat.</h1>
              <p className="mt-4 max-w-lg text-muted-foreground">Beli token per meter, simpan riwayatnya, dan dapatkan pengingat sebelum listrik habis. Tanpa rekap manual.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/masuk?daftar" className={buttonVariants()}>Mulai tambah meter</Link>
                <a href="#cara-kerja" className={buttonVariants({ variant: 'outline' })}>Lihat cara kerja</a>
              </div>
            </div>
            <Panel className="grid gap-4" aria-label="Contoh tampilan">
              <p className="text-xs text-muted-foreground">Contoh tampilan</p>
              <div>
                <p className="font-semibold">Kos Melati · Kamar 02</p>
                <p className="font-mono text-xs text-muted-foreground">538291048822</p>
              </div>
              <div className="rounded-lg border bg-background p-4">
                <p className="text-xs text-muted-foreground">Perkiraan sisa</p>
                <p className="text-2xl font-semibold">± 8,2 kWh</p>
                <p className="text-xs text-muted-foreground">cukup untuk sekitar 2 hari</p>
              </div>
              <p className="flex items-center gap-2 text-sm font-medium text-amber-900"><Bell className="size-4" aria-hidden />Waktunya beli token Rp 100.000</p>
            </Panel>
          </div>
        </section>
        <section className="mx-auto max-w-5xl px-4 py-14">
          <h2 className="text-2xl font-semibold tracking-tight">Dibuat untuk pengelola banyak meter</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <Panel key={title}>
                <Icon className="size-5 text-primary" aria-hidden />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </Panel>
            ))}
          </div>
        </section>
        <section id="cara-kerja" className="scroll-mt-16 border-y bg-card">
          <div className="mx-auto max-w-5xl px-4 py-14">
            <h2 className="text-2xl font-semibold tracking-tight">Cara kerja</h2>
            <ol className="mt-6 grid gap-4 md:grid-cols-3">
              {STEPS.map(([title, text], index) => (
                <li key={title} className="rounded-xl border bg-background p-5">
                  <p className="text-xs font-medium text-primary">Langkah {index + 1}</p>
                  <h3 className="mt-1 font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                </li>
              ))}
            </ol>
            <ul className="mt-6 grid gap-2 text-sm text-muted-foreground">
              <li className="flex gap-2"><CircleCheck className="size-5 shrink-0 text-green-700" aria-hidden />Tidak ada saldo yang mengendap: Anda membayar per pembelian.</li>
              <li className="flex gap-2"><Receipt className="size-5 shrink-0 text-green-700" aria-hidden />Riwayat bisa diunduh sebagai CSV untuk rekap dan penagihan.</li>
            </ul>
          </div>
        </section>
      </main>
      <footer className="mx-auto max-w-5xl px-4 py-8"><Disclaimer /></footer>
    </>
  )
}
