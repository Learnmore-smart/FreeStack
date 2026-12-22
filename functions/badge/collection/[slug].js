/**
 * Cloudflare Pages Function: dynamic per-collection badge SVG endpoint.
 * Route: /badge/collection/<slug>.svg  (also accepts /badge/collection/<slug>).
 *
 * Reads the build-time /_data/badge-index.json artifact (which now carries
 * per-collection [total, verified] counts) instead of loading the catalog.
 */
const SLUG_RE = /^[a-z0-9-]{1,140}$/;
const YEAR_MONTH_RE = /^\d{4}-\d{2}$/;

const BADGE_HEADERS = {
  'Content-Type': 'image/svg+xml; charset=utf-8',
  'Cache-Control': 'public, max-age=3600, s-maxage=86400',
  'Access-Control-Allow-Origin': '*',
  'Cross-Origin-Resource-Policy': 'cross-origin',
  'X-Content-Type-Options': 'nosniff',
};

let cachedIndexPromise = null;

export function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function estimateTextWidth(text) {
  let width = 0;
  for (const ch of text) {
    if (ch === 'i' || ch === 'l' || ch === 'I' || ch === '.' || ch === ' ') width += 3.6;
    else if (ch === '·') width += 4.2;
    else if (ch === 'm' || ch === 'w' || ch === 'M' || ch === 'W') width += 8.4;
    else if (ch >= 'A' && ch <= 'Z') width += 7.0;
    else width += 6.1;
  }
  return Math.ceil(width);
}

export function renderBadgeSvg({ label = 'FreeStack', message, color = '#7cd88b' }) {
  const safeLabel = escapeXml(label);
  const safeMessage = escapeXml(message);
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#7cd88b';

  const leftTextWidth = estimateTextWidth(label);
  const rightTextWidth = estimateTextWidth(message);
  const leftWidth = Math.max(76, leftTextWidth + 22);
  const rightWidth = Math.max(82, rightTextWidth + 22);
  const totalWidth = leftWidth + rightWidth + 4;
  const leftCenter = (leftWidth / 2).toFixed(1);
  const rightX = leftWidth;
  const rightCenter = (rightX + rightWidth / 2).toFixed(1);
  const aria = escapeXml(`${label}: ${message}`);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="24" role="img" aria-label="${aria}">`,
    `  <title>${aria}</title>`,
    `  <rect width="${totalWidth}" height="24" rx="12" fill="#101014"/>`,
    `  <rect x="${rightX}" y="2" width="${rightWidth + 2}" height="20" rx="10" fill="${safeColor}"/>`,
    `  <text x="${leftCenter}" y="16" fill="#f7f5f0" font-family="system-ui,-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="11" font-weight="800" text-anchor="middle">${safeLabel}</text>`,
    `  <text x="${rightCenter}" y="16" fill="#101014" font-family="system-ui,-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="11" font-weight="700" text-anchor="middle">${safeMessage}</text>`,
    `</svg>`,
    '',
  ].join('\n');
}

function renderCollectionBadgeSvg(slug, entry) {
  const total = (entry && entry[0]) ?? 0;
  const verified = (entry && entry[1]) ?? 0;
  let message;
  let color;
  if (total > 0 && verified === total) {
    message = `${total} Verified`;
    color = '#7cd88b';
  } else if (verified > 0) {
    message = `${verified} Verified · ${total} Total`;
    color = '#ffd644';
  } else if (total > 0) {
    message = `${total} Listings`;
    color = '#e5e2db';
  } else {
    message = 'Not Listed';
    color = '#e5e2db';
  }
  return renderBadgeSvg({ label: 'FreeStack', message, color });
}

async function loadBadgeIndex(context) {
  if (cachedIndexPromise) return cachedIndexPromise;
  cachedIndexPromise = (async () => {
    try {
      const assetUrl = new URL('/_data/badge-index.json', context.request.url);
      const res = await context.env.ASSETS.fetch(new Request(assetUrl.toString()));
      if (!res.ok) return null;
      const data = await res.json();
      if (data && typeof data === 'object' && data.collections && typeof data.collections === 'object') {
        return data.collections;
      }
      return null;
    } catch {
      cachedIndexPromise = null;
      return null;
    }
  })();
  return cachedIndexPromise;
}

export async function onRequestGet(context) {
  const rawParam =
    typeof context.params?.slug === 'string' ? context.params.slug : '';
  const slug = rawParam.toLowerCase().replace(/\.svg$/i, '');

  if (!SLUG_RE.test(slug)) {
    return new Response(renderBadgeSvg({ message: 'Invalid Slug', color: '#e5e2db' }), {
      status: 404,
      headers: {
        ...BADGE_HEADERS,
        'Cache-Control': 'public, max-age=300',
      },
    });
  }

  const collections = await loadBadgeIndex(context);
  if (!collections || !Object.prototype.hasOwnProperty.call(collections, slug)) {
    return new Response(renderBadgeSvg({ message: 'Not Listed', color: '#e5e2db' }), {
      status: 404,
      headers: {
        ...BADGE_HEADERS,
        'Cache-Control': 'public, max-age=300',
      },
    });
  }

  return new Response(renderCollectionBadgeSvg(slug, collections[slug]), {
    status: 200,
    headers: BADGE_HEADERS,
  });
}
