import type { NextApiRequest, NextApiResponse } from 'next'
import { getServiceClient } from '../../lib/supabase'
import { verifyPin } from '../../lib/auth'
import { emptyPlanData } from '../../lib/fields'

async function checkAuth(req: NextApiRequest, res: NextApiResponse): Promise<boolean> {
  const pin = req.headers['x-pin'] as string
  if (!pin) { res.status(401).json({ error: 'Unauthorized' }); return false }
  const ok = await verifyPin(pin)
  if (!ok) { res.status(401).json({ error: 'Unauthorized' }); return false }
  return true
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!(await checkAuth(req, res))) return
  const db = getServiceClient()

  if (req.method === 'GET') {
    const { data, error } = await db
      .from('people')
      .select('id, name, created_at, current_data, relationship')
      .order('created_at', { ascending: true })
    if (error) return res.status(500).json({ error: error.message })
    return res.json(data)
  }

  if (req.method === 'POST') {
    const { name } = req.body
    const current_data = emptyPlanData()
    current_data.fullName = name || ''
    const { data, error } = await db
      .from('people')
      .insert({ name: name || 'Unnamed', current_data, relationship: '' })
      .select()
      .single()
    if (error) return res.status(500).json({ error: error.message })
    return res.json(data)
  }

  if (req.method === 'PATCH') {
    const { id, current_data, name } = req.body
    if (!id) return res.status(400).json({ error: 'ID required' })
    const { error } = await db
      .from('people')
      .update({ current_data, name: name || 'Unnamed', relationship: current_data?.relationship || '' })
      .eq('id', id)
    if (error) return res.status(500).json({ error: error.message })
    return res.json({ ok: true })
  }

  if (req.method === 'DELETE') {
    const { id } = req.body
    if (!id) return res.status(400).json({ error: 'ID required' })
    await db.from('versions').delete().eq('person_id', id)
    await db.from('people').delete().eq('id', id)
    return res.json({ ok: true })
  }

  res.status(405).end()
}
