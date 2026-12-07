const NAVER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Referer: 'https://finance.naver.com/',
  Accept: 'application/json, text/plain, */*',
};

const VALID_PERIODS = new Set(['day', 'week', 'month', 'year']);

function formatLabel(rawDateStr, period) {
  if (!rawDateStr) return '';
  if (rawDateStr.length >= 12) {
    // YYYYMMDDHHmmss
    const mm = rawDateStr.slice(4, 6);
    const dd = rawDateStr.slice(6, 8);
    const hh = rawDateStr.slice(8, 10);
    const mi = rawDateStr.slice(10, 12);
    return period === 'day' ? `${hh}:${mi}` : `${mm}.${dd} ${hh}:${mi}`;
  }
  if (rawDateStr.length === 8) {
    // YYYYMMDD
    const yy = rawDateStr.slice(2, 4);
    const mm = rawDateStr.slice(4, 6);
    const dd = rawDateStr.slice(6, 8);
    return period === 'year' ? `${yy}.${mm}` : `${mm}.${dd}`;
  }
  return rawDateStr;
}

export async function fetchNdxChartData(periodInput = 'month') {
  const period = VALID_PERIODS.has(periodInput) ? periodInput : 'month';
  const url = `https://api.stock.naver.com/chart/foreign/index/.NDX?periodType=${period}`;

  const res = await fetch(url, { headers: NAVER_HEADERS, signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    throw new Error(`Naver NDX chart API HTTP error: ${res.status}`);
  }

  const json = await res.json();
  const rawList =
    Array.isArray(json?.priceInfos) && json.priceInfos.length > 0
      ? json.priceInfos
      : Array.isArray(json?.lastPriceInfos)
        ? json.lastPriceInfos
        : [];

  let points = rawList
    .map((p) => {
      const price = Number(p.currentPrice ?? p.closePrice ?? 0);
      const rawTime = String(p.localDateTime ?? p.localDate ?? '');
      return {
        time: rawTime,
        label: formatLabel(rawTime, period),
        price,
        open: Number(p.openPrice ?? price),
        high: Number(p.highPrice ?? price),
        low: Number(p.lowPrice ?? price),
        volume: Number(p.accumulatedTradingVolume ?? 0),
      };
    })
    .filter((pt) => pt.price > 0);

  // Downsample intraday dense points cleanly to <= 90 points for crisp SVG rendering
  if (points.length > 90) {
    const step = Math.ceil(points.length / 80);
    const sampled = points.filter((_, idx) => idx % step === 0 || idx === points.length - 1);
    points = sampled;
  }

  const latestPrice = points.length > 0 ? points[points.length - 1].price : Number(json?.lastClosePrice ?? 0);
  const basePrice =
    period === 'day' && json?.lastClosePrice
      ? Number(json.lastClosePrice)
      : points.length > 0
        ? points[0].price
        : latestPrice;

  const change = Number((latestPrice - basePrice).toFixed(2));
  const changeRate = basePrice > 0 ? Number((((latestPrice - basePrice) / basePrice) * 100).toFixed(2)) : 0;

  return {
    ok: true,
    code: '.NDX',
    period,
    marketStatus: json?.marketStatus || 'OPEN',
    latestPrice,
    basePrice,
    change,
    changeRate,
    points,
    updatedAt: new Date().toISOString(),
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate=20');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const period = typeof req.query?.period === 'string' ? req.query.period : 'month';
    const payload = await fetchNdxChartData(period);
    return res.status(200).json(payload);
  } catch (err) {
    console.error('[api/ndx-chart] error:', err);
    return res.status(502).json({
      ok: false,
      error: 'NASDAQ 100 차트 데이터를 불러오지 못했습니다.',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
