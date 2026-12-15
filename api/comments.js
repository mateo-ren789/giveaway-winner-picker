// GET /api/comments?id=RUN_ID&platform=instagram|tiktok  ->  { comments: [{ id, u, t, pic }] }
import { send, checkAccess, apify, normalize } from './_lib.js';

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (!checkAccess(req, res)) return;
  const q = new URL(req.url, 'http://x').searchParams;
  const id = q.get('id') || '';
  const platform = q.get('platform') === 'tiktok' ? 'tiktok' : 'instagram';
  if (!/^[A-Za-z0-9]+$/.test(id)) return send(res, 400, { error: 'Bad run id' });
  try {
    const out = [];
    for (let offset = 0; offset < 50000; offset += 1000) {
      const items = await apify(`/v2/actor-runs/${id}/dataset/items?clean=true&format=json&limit=1000&offset=${offset}`);
      if (!Array.isArray(items) || !items.length) break;
      for (const it of items) {
        const c = normalize(platform, it);
        if (c.u) out.push(c);
      }
      if (items.length < 1000) break;
    }
    send(res, 200, { comments: out });
  } catch (e) {
    send(res, e.status || 500, { error: e.message });
  }
}
