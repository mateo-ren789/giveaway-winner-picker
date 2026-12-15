// POST /api/start  { urls: ["https://www.instagram.com/reel/...", "https://www.tiktok.com/@x/video/..."] }
// Starts one Apify run per link and returns the run ids. The page then polls /api/status.
import { send, checkAccess, platformOf, actorFor, inputFor, apify } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST' });
  if (!checkAccess(req, res)) return;
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const urls = [...new Set(((body && body.urls) || []).map(s => String(s).trim()).filter(Boolean))].slice(0, 10);
  if (!urls.length) return send(res, 400, { error: 'Paste at least one Instagram or TikTok link.' });

  const runs = [];
  for (const url of urls) {
    const platform = platformOf(url);
    if (!platform) { runs.push({ url, error: 'Not an Instagram or TikTok link' }); continue; }
    try {
      const j = await apify(`/v2/acts/${actorFor(platform)}/runs`, { method: 'POST', body: JSON.stringify(inputFor(platform, url)) });
      runs.push({ url, platform, id: j.data.id, status: j.data.status });
    } catch (e) {
      runs.push({ url, platform, error: e.message });
    }
  }
  send(res, 200, { runs });
}
