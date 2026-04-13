import type { NextApiRequest, NextApiResponse } from 'next'
import { getServiceClient } from '../../lib/supabase'
import { verifyPin } from '../../lib/auth'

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
    const { personId } = req.query
    if (!personId) return res.status(400).json({ error: 'personId required' })
    const { data, error } = await db
      .from('versions')
      .select('id, person_id, note, created_at, data')
      .eq('person_id', personId)
      .order('created_at', { ascending: true })
    if (error) return res.status(500).json({ error: error.message })
    return res.json(data)
  }

  if (req.method === 'POST') {
    const { personId, note, data } = req.body
    if (!personId || !data) return res.status(400).json({ error: 'personId and data required' })
    const { data: row, error } = await db
      .from('versions')
      .insert({ person_id: personId, note: note || 'Manual save', data })
      .select()
      .single()
    if (error) return res.status(500).json({ error: error.message })
    return res.json(row)
  }

  res.status(405).end()
}
