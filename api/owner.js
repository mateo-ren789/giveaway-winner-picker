// GET /api/owner?url=POST_URL  ->  { platform, u, pic }
// Finds who posted an Instagram or TikTok post, with their profile photo,
// so the page can exclude that account from the draw automatically.
import { send, checkAccess, platformOf, apify } from './_lib.js';

export const config = { maxDuration: 120 };

const IG_POST_ACTOR = () => process.env.IG_POST_ACTOR || 'apify~instagram-scraper';
const TT_POST_ACTOR = () => process.env.TT_POST_ACTOR || 'clockworks~tiktok-video-scraper';

// Reads "authorMeta.avatar" whether the actor returns it flat or nested.
const read = (it, key) => {
  if (it[key] !== undefined) return it[key];
  return key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), it);
};
const first = (it, ...keys) => {
  for (const k of keys) { const v = read(it, k); if (typeof v === 'string' && v) return v; }
  return '';
};

async function runSync(actor, input) {
  const items = await apify(`/v2/acts/${actor}/run-sync-get-dataset-items?timeout=100&clean=true`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return Array.isArray(items) ? items : [];
}

export default async function handler(req, res) {
  if (!checkAccess(req, res)) return;
  const url = String(new URL(req.url, 'http://x').searchParams.get('url') || '').trim();
  const platform = platformOf(url);
  if (!platform) return send(res, 400, { error: 'Not an Instagram or TikTok link' });
  try {
    if (platform === 'tiktok') {
      const [it = {}] = await runSync(TT_POST_ACTOR(), { postURLs: [url], shouldDownloadVideos: false, shouldDownloadCovers: false });
      return send(res, 200, {
        platform,
        u: first(it, 'authorMeta.name', 'author.uniqueId').toLowerCase(),
        pic: first(it, 'authorMeta.avatar', 'authorMeta.originalAvatarUrl', 'author.avatarThumb'),
      });
    }
    const [it = {}] = await runSync(IG_POST_ACTOR(), { directUrls: [url], resultsType: 'posts', resultsLimit: 1 });
    const u = first(it, 'ownerUsername', 'owner.username').toLowerCase();
    let pic = first(it, 'ownerProfilePicUrl', 'owner.profile_pic_url', 'owner.profilePicUrl');
    if (u && !pic) {
      try {
        const [p = {}] = await runSync(IG_POST_ACTOR(), { directUrls: [`https://www.instagram.com/${u}/`], resultsType: 'details', resultsLimit: 1 });
        pic = first(p, 'profilePicUrlHD', 'profilePicUrl');
      } catch {}
    }
    send(res, 200, { platform, u, pic });
  } catch (e) {
    send(res, e.status || 500, { error: e.message });
  }
}
