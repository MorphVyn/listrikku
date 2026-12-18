import { supabase } from './supabase'

export async function listProperties() {
  const { data } = await supabase.from('properties').select('name').order('name').throwOnError()
  return data.map((property) => property.name)
}

export async function findOrCreateProperty(input: string) {
  const name = input.trim()
  if (!name) return null
  const { data } = await supabase.from('properties').select('id').eq('name', name).maybeSingle().throwOnError()
  return data?.id ?? (await supabase.from('properties').insert({ name }).select('id').single().throwOnError()).data.id
}
