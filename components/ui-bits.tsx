import type { ComponentProps, ReactNode } from 'react'
import { Label } from '@/components/ui/label'
import { rupiah } from '@/lib/format'

export const PageTitle = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div>
    <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
    {children && <p className="mt-1 text-sm text-muted-foreground">{children}</p>}
  </div>
)

export const Panel = ({ className = '', ...props }: ComponentProps<'section'>) => (
  <section className={`min-w-0 rounded-xl border bg-card shadow-xs ${/\bp-\d/.test(className) ? '' : 'p-5'} ${className}`} {...props} />
)

export const Stat = ({ label, value, children }: { label: string; value: string; children?: ReactNode }) => (
  <Panel>
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="mt-1 text-xl font-semibold">{value}</p>
    <div className="mt-1 text-xs text-muted-foreground">{children}</div>
  </Panel>
)

export const Field = ({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) => (
  <div className="grid gap-1.5">
    <Label htmlFor={id}>{label}</Label>
    {children}
    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
  </div>
)

export const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 border-b py-2.5 text-sm last:border-0">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="text-right font-medium">{children}</dd>
  </div>
)

type NominalProps = { legend: string; options: number[]; value: number; onChange: (value: number) => void }
export const NominalPicker = ({ legend, options, value, onChange }: NominalProps) => (
  <fieldset>
    <legend className="mb-2 text-sm font-medium">{legend}</legend>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {options.map((option) => (
        <label key={option} className="relative cursor-pointer rounded-lg border bg-card px-2 py-3 text-center text-sm font-medium has-checked:border-primary has-checked:bg-accent has-checked:text-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
          <input type="radio" name={legend} className="sr-only" checked={value === option} onChange={() => onChange(option)} />
          {rupiah(option)}
        </label>
      ))}
    </div>
  </fieldset>
)

export const SearchInput = (props: ComponentProps<'input'>) => (
  <input type="search" aria-label="Cari unit atau ID pelanggan" placeholder="Cari unit atau ID…"
    className="h-11 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:w-64 md:text-sm" {...props} />
)
