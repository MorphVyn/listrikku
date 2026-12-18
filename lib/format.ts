const rupiahFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const kwhFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 })
const dateTimeFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

export const rupiah = (value: number) => `Rp ${rupiahFormat.format(value)}`
export const kwh = (value: number) => `${kwhFormat.format(value)} kWh`
export const dateTime = (value: string) => dateTimeFormat.format(new Date(value))
export const groupToken = (token: string) => token.replace(/(\d{4})(?=\d)/g, '$1 ')
export const txCode = (id: string) => `LK-${id.slice(0, 8).toUpperCase()}`
export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'Terjadi kesalahan. Coba lagi.'
