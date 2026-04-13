import { getServiceClient } from './supabase'
import bcrypt from 'bcryptjs'

const SETTINGS_KEY = 'app_pin_hash'

export async function getPinHash(): Promise<string | null> {
  const client = getServiceClient()
  const { data } = await client
    .from('settings')
    .select('value')
    .eq('key', SETTINGS_KEY)
    .single()
  return data?.value ?? null
}

export async function setPinHash(pin: string): Promise<void> {
  const hash = await bcrypt.hash(pin, 10)
  const client = getServiceClient()
  await client.from('settings').upsert({ key: SETTINGS_KEY, value: hash })
}

export async function verifyPin(pin: string): Promise<boolean> {
  const hash = await getPinHash()
  if (!hash) return false
  return bcrypt.compare(pin, hash)
}
