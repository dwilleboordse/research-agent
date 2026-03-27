import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  const clientId = req.query.clientId;
  if (!clientId) return res.status(400).json({ error: 'clientId required' });
  const key = 'research-reports-' + clientId;

  if (req.method === 'GET') {
    try {
      const reports = (await kv.get(key)) || [];
      return res.status(200).json({ reports });
    } catch (e) { return res.status(200).json({ reports: [] }); }
  }

  if (req.method === 'POST') {
    const { report } = req.body;
    try {
      const existing = (await kv.get(key)) || [];
      existing.push({ date: new Date().toISOString(), report });
      // Keep last 20 reports
      const trimmed = existing.slice(-20);
      await kv.set(key, trimmed);
      return res.status(200).json({ ok: true });
    } catch (e) { return res.status(500).json({ error: e.message }); }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
