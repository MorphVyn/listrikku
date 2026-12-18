'use client'
import { useCallback, useEffect, useState } from 'react'
import { estimateRemaining, reminderDue } from './estimate'
import { errorText } from './format'
import { supabase } from './supabase'

const PAGE = 1000 // batas baris Supabase per permintaan

async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: Error | null }>) {
  const rows: T[] = []
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE - 1)
    if (error) throw error
    rows.push(...data!)
    if (data!.length < PAGE) return rows
  }
}

export const fetchTransactions = () =>
  fetchAll((from, to) => supabase.from('transactions')
    .select('*, meters!inner(label, idpel, properties(name))')
    .order('created_at', { ascending: false }).order('id').range(from, to))
export type Transaction = Awaited<ReturnType<typeof fetchTransactions>>[number]

const PAID = ['dibayar', 'diproses', 'sukses']

async function fetchMeters() {
  const [meters, readings, transactions] = await Promise.all([
    fetchAll((from, to) => supabase.from('meters').select('*, properties(name), topup_rules(*)').order('label').order('id').range(from, to)),
    fetchAll((from, to) => supabase.from('meter_readings').select('*').order('read_at', { ascending: false }).order('id').range(from, to)),
    fetchTransactions(),
  ])
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime()

  return meters.map((meter) => {
    const own = transactions.filter((tx) => tx.meter_id === meter.id)
    const bought = own.filter((tx) => tx.status === 'sukses')
    const spent = own.filter((tx) => PAID.includes(tx.status) && Date.parse(tx.paid_at!) >= monthStart)
      .reduce((sum, tx) => sum + tx.amount + tx.fee, 0)
    const estimate = estimateRemaining(
      readings.filter((r) => r.meter_id === meter.id).map((r) => ({ kwh: r.kwh_remaining, at: r.read_at })),
      bought.map((tx) => ({ kwh: tx.kwh!, at: tx.filled_at ?? tx.completed_at! })),
    )
    const rule = meter.topup_rules
    const alerts = [
      estimate && estimate.daysLeft <= 3 && 'Hampir habis',
      rule?.active && reminderDue(rule.interval_days, bought[0]?.completed_at ?? null) && 'Waktunya beli',
      bought.some((tx) => !tx.filled_at) && 'Token belum diisi',
      meter.monthly_budget && spent >= meter.monthly_budget && 'Anggaran habis',
    ].filter((alert): alert is string => Boolean(alert))
    return { ...meter, rule, spent, estimate, alerts, unfilled: bought.find((tx) => !tx.filled_at)?.id }
  })
}
export type Meter = Awaited<ReturnType<typeof fetchMeters>>[number]

function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState('')
  const reload = useCallback(
    () => load().then((value) => { setData(value); setError('') }, (cause) => setError(errorText(cause))),
    [load],
  )
  useEffect(() => { void reload() }, [reload])
  return { data, error, reload }
}

export const useMeters = () => useLoad(fetchMeters)
export const useTransactions = () => useLoad(fetchTransactions)
