function isPrivateOrLoopbackIp(rawIp) {
  if (!rawIp) return true;
  const ip = String(rawIp).trim().replace(/^::ffff:/, '');
  if (!ip || ip === '::1' || ip === 'localhost' || ip === 'unknown') return true;
  if (ip === '127.0.0.1' || ip.startsWith('127.')) return true;
  if (ip.startsWith('10.')) return true;
  if (ip.startsWith('192.168.')) return true;
  if (ip.startsWith('169.254.')) return true;
  if (ip.startsWith('fe80:') || ip.startsWith('fc00:') || ip.startsWith('fd')) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  return false;
}

function extractClientIp(req) {
  const candidates = [];
  const headers = req.headers || {};

  const pushHeader = (val) => {
    if (!val) return;
    const parts = String(val)
      .split(',')
      .map((s) => s.trim().replace(/^::ffff:/, ''))
      .filter(Boolean);
    candidates.push(...parts);
  };

  pushHeader(headers['x-vercel-forwarded-for']);
  pushHeader(headers['cf-connecting-ip']);
  pushHeader(headers['x-real-ip']);
  pushHeader(headers['x-forwarded-for']);
  pushHeader(req.socket?.remoteAddress);

  for (const ip of candidates) {
    if (!isPrivateOrLoopbackIp(ip)) {
      return ip;
    }
  }
  return null;
}

function decodeHeaderValue(val) {
  if (!val) return '';
  try {
    return decodeURIComponent(String(val)).trim();
  } catch {
    return String(val).trim();
  }
}

export async function resolveVisitorInfo(req) {
  const headers = req.headers || {};
  const ip = extractClientIp(req);
  let country = decodeHeaderValue(headers['x-vercel-ip-country'] || headers['cf-ipcountry']);
  let city = decodeHeaderValue(headers['x-vercel-ip-city']);

  if (ip && (!country || !city)) {
    try {
      const geoRes = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
        signal: AbortSignal.timeout(4000),
      });
      if (geoRes.ok) {
        const geo = await geoRes.json();
        if (geo && geo.success !== false) {
          if (!country && geo.country) country = String(geo.country);
          if (!city && geo.city) city = String(geo.city);
        }
      }
    } catch {
      // Client 3-tier backup handles resolution if upstream geo lookup fails
    }
  }

  return {
    ok: true,
    ip: ip || null,
    country: country || null,
    city: city || null,
    needsClientLookup: !ip || !country,
    userAgent: String(headers['user-agent'] || ''),
    referrer: String(headers['referer'] || headers['referrer'] || ''),
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const info = await resolveVisitorInfo(req);
    return res.status(200).json(info);
  } catch (err) {
    console.error('[api/visitor-info] error:', err);
    return res.status(200).json({
      ok: true,
      ip: null,
      country: null,
      city: null,
      needsClientLookup: true,
      userAgent: String(req.headers?.['user-agent'] || ''),
      referrer: String(req.headers?.['referer'] || ''),
    });
  }
}
