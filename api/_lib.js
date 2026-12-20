// Shared helpers for the serverless functions.
// Env vars (set in Vercel > Project > Settings > Environment Variables):
//   APIFY_TOKEN       required, your Apify API token
//   APP_ACCESS_CODE   optional but recommended, a code you type on the page so strangers can't spend your Apify credit
//   IG_ACTOR          optional, default apidojo~instagram-comments-scraper-api (pages through every comment;
//                     needs a paid Apify plan, free accounts are capped at 10 comments per run)
//   TT_ACTOR          optional, default clockworks~tiktok-comments-scraper
//   MAX_COMMENTS      optional, default 5000 per post
//   APIFY_BASE        optional, only for local testing

export const APIFY = () => (process.env.APIFY_BASE || 'https://api.apify.com').replace(/\/$/, '');
export const TOKEN = () => process.env.APIFY_TOKEN || '';

export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export function checkAccess(req, res) {
  const code = process.env.APP_ACCESS_CODE;
  if (!TOKEN()) { send(res, 500, { error: 'APIFY_TOKEN is not set on the server.' }); return false; }
  if (code && req.headers['x-access-code'] !== code) { send(res, 401, { error: 'Wrong access code.' }); return false; }
  return true;
}

export function platformOf(url) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '');
    if (h.endsWith('instagram.com')) return 'instagram';
    if (h.endsWith('tiktok.com')) return 'tiktok';
  } catch {}
  return null;
}

export function actorFor(platform) {
  return platform === 'instagram'
    ? (process.env.IG_ACTOR || 'apidojo~instagram-comments-scraper-api')
    : (process.env.TT_ACTOR || 'clockworks~tiktok-comments-scraper');
}

export function inputFor(platform, url) {
  const max = parseInt(process.env.MAX_COMMENTS || '5000', 10);
  return platform === 'instagram'
    ? { startUrls: [url], maxCommentsPerPost: max, maxItems: max, maxRepliesPerComment: 0, deduplicateResults: true,
        // same limits for the older apify~instagram-comment-scraper, if IG_ACTOR points back to it
        directUrls: [url], resultsLimit: max, includeNestedComments: false, isNewestComments: false }
    : { postURLs: [url], commentsPerPost: max, maxRepliesPerComment: 0 };
}

export async function apify(path, opts = {}) {
  const sep = path.includes('?') ? '&' : '?';
  const r = await fetch(`${APIFY()}${path}${sep}token=${encodeURIComponent(TOKEN())}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  if (!r.ok) {
    const msg = (json && json.error && json.error.message) || text.slice(0, 200) || `Apify error ${r.status}`;
    const e = new Error(msg); e.status = r.status; throw e;
  }
  return json;
}

// Turn one scraped item into { id, u, t, pic } whatever the actor's field names are.
export function normalize(platform, it) {
  const pick = (...v) => v.find(x => typeof x === 'string' && x.length) || '';
  if (platform === 'instagram') {
    return {
      id: String(it.id || it.pk || ''),
      u: pick(it.ownerUsername, it.owner && it.owner.username, it.user && it.user.username, it.username).toLowerCase(),
      t: pick(it.text, it.message, it.comment),
      pic: pick(it.ownerProfilePicUrl, it.owner && (it.owner.profile_pic_url || it.owner.profilePicUrl), it.user && (it.user.profilePicUrl || it.user.profile_pic_url), it.profilePicUrl),
    };
  }
  return {
    id: String(it.cid || it.id || ''),
    u: pick(it.uniqueId, it.user && it.user.uniqueId, it.username).toLowerCase(),
    t: pick(it.text, it.comment),
    pic: pick(it.avatarThumbnail, it.user && (it.user.avatarThumbnail || it.user.avatar_thumb), it.avatar),
  };
}
