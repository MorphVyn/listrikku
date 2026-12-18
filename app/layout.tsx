import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] })
const jetbrains = JetBrains_Mono({ variable: '--font-jetbrains', subsets: ['latin'] })

export const metadata: Metadata = {
  title: { default: 'ListrikKu — token listrik untuk banyak meter', template: '%s · ListrikKu' },
  description: 'Beli, catat, dan ingatkan token listrik prabayar untuk kos dan rumah. Bukan aplikasi resmi PLN.',
}
export const viewport: Viewport = { themeColor: '#284bd1' }

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="id" className={`${inter.variable} ${jetbrains.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  )
}
