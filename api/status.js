// GET /api/status?ids=runA,runB  ->  { runs: [{ id, status, count }] }
import { send, checkAccess, apify } from './_lib.js';

export default async function handler(req, res) {
  if (!checkAccess(req, res)) return;
  const ids = String(new URL(req.url, 'http://x').searchParams.get('ids') || '').split(',').filter(s => /^[A-Za-z0-9]+$/.test(s)).slice(0, 10);
  const runs = await Promise.all(ids.map(async id => {
    try {
      const r = await apify(`/v2/actor-runs/${id}`);
      let count = 0;
      try { const d = await apify(`/v2/datasets/${r.data.defaultDatasetId}`); count = d.data.itemCount || 0; } catch {}
      return { id, status: r.data.status, count };
    } catch (e) {
      return { id, status: 'ERROR', error: e.message, count: 0 };
    }
  }));
  send(res, 200, { runs });
}
