// GET /api/avatar?u=<profile picture url>
// Instagram and TikTok block their photos from showing on other websites, so the server fetches
// the photo and passes it to the page. Only their photo servers are allowed.
const ALLOWED = [/\.cdninstagram\.com$/, /\.fbcdn\.net$/, /\.tiktokcdn\.com$/, /\.tiktokcdn-us\.com$/, /\.tiktokcdn-eu\.com$/, /\.ibyteimg\.com$/, /\.muscdn\.com$/, /\.byteoversea\.com$/];

export default async function handler(req, res) {
  const raw = new URL(req.url, 'http://x').searchParams.get('u') || '';
  let target;
  try { target = new URL(raw); } catch { res.statusCode = 400; return res.end('bad url'); }
  const extra = process.env.AVATAR_EXTRA_HOST; // local testing only
  const ok = extra && target.host === extra ? true : target.protocol === 'https:' && ALLOWED.some(r => r.test(target.hostname));
  if (!ok) { res.statusCode = 403; return res.end('host not allowed'); }
  try {
    const r = await fetch(target, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'image/*' } });
    const type = r.headers.get('content-type') || '';
    if (!r.ok || !type.startsWith('image/')) { res.statusCode = 404; return res.end('no image'); }
    const buf = Buffer.from(await r.arrayBuffer());
    res.statusCode = 200;
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.end(buf);
  } catch {
    res.statusCode = 502; res.end('fetch failed');
  }
}
