type Cell = string | number | null

// Titik koma dan BOM supaya langsung rapi di Excel berbahasa Indonesia.
export const toCsv = (rows: Cell[][]) =>
  '\uFEFF' + rows.map((row) => row.map((cell) => {
    const text = String(cell ?? '')
    // Label diketik pengguna: cegah dijalankan sebagai rumus.
    return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`
  }).join(';')).join('\r\n')

export function downloadCsv(filename: string, rows: Cell[][]) {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }))
  Object.assign(document.createElement('a'), { href: url, download: filename }).click()
  URL.revokeObjectURL(url)
}
