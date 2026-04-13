import type { NextApiRequest, NextApiResponse } from 'next'
import { getPinHash, setPinHash, verifyPin } from '../../lib/auth'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    const hash = await getPinHash()
    return res.json({ hasPin: !!hash })
  }

  if (req.method === 'POST') {
    const { action, pin, newPin } = req.body
    if (!pin) return res.status(400).json({ error: 'PIN required' })

    if (action === 'setup') {
      const existing = await getPinHash()
      if (existing) return res.status(403).json({ error: 'PIN already set' })
      await setPinHash(pin)
      return res.json({ ok: true })
    }

    if (action === 'verify') {
      const ok = await verifyPin(pin)
      return res.json({ ok })
    }

    if (action === 'change') {
      const ok = await verifyPin(pin)
      if (!ok) return res.status(401).json({ error: 'Incorrect current PIN' })
      if (!newPin) return res.status(400).json({ error: 'New PIN required' })
      await setPinHash(newPin)
      return res.json({ ok: true })
    }

    return res.status(400).json({ error: 'Unknown action' })
  }

  res.status(405).end()
}
