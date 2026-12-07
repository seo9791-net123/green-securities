const NAVER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Referer: 'https://finance.naver.com/',
  Accept: 'application/json, text/plain, */*',
};

const VALID_CODES = new Set(['005930', '000660', '005380', 'KPI200']);
const VALID_TIMEFRAMES = new Set(['1m', '5m', 'day']);

function formatMinuteLabel(rawTime) {
  if (!rawTime || rawTime.length < 12) return rawTime || '';
  return `${rawTime.slice(8, 10)}:${rawTime.slice(10, 12)}`;
}

function formatDayLabel(rawDate) {
  if (!rawDate || rawDate.length < 8) return rawDate || '';
  return `${rawDate.slice(4, 6)}.${rawDate.slice(6, 8)}`;
}

function attachMovingAverages(candles) {
  return candles.map((candle, idx) => {
    let ma5 = null;
    if (idx >= 4) {
      let sum = 0;
      for (let i = idx - 4; i <= idx; i++) sum += candles[i].close;
      ma5 = Number((sum / 5).toFixed(2));
    }

    let ma20 = null;
    if (idx >= 19) {
      let sum = 0;
      for (let i = idx - 19; i <= idx; i++) sum += candles[i].close;
      ma20 = Number((sum / 20).toFixed(2));
    }

    return {
      ...candle,
      ma5,
      ma20,
    };
  });
}

function aggregateFiveMinuteCandles(oneMinuteBars) {
  const buckets = [];
  let currentKey = '';
  let currentBucket = null;

  for (const bar of oneMinuteBars) {
    const raw = bar.time;
    const datePrefix = raw.slice(0, 10); // YYYYMMDDHH
    const minVal = Number(raw.slice(10, 12) || 0);
    const bucketMin = String(Math.floor(minVal / 5) * 5).padStart(2, '0');
    const key = `${datePrefix}${bucketMin}`;

    if (key !== currentKey || !currentBucket) {
      if (currentBucket) buckets.push(currentBucket);
      currentKey = key;
      currentBucket = {
        time: `${key}00`,
        label: `${raw.slice(8, 10)}:${bucketMin}`,
        open: bar.open,
        high: bar.high,
        low: bar.low,
        close: bar.close,
        volume: bar.volume,
      };
    } else {
      currentBucket.high = Math.max(currentBucket.high, bar.high);
      currentBucket.low = Math.min(currentBucket.low, bar.low);
      currentBucket.close = bar.close;
      currentBucket.volume += bar.volume;
    }
  }
  if (currentBucket) buckets.push(currentBucket);
  return buckets;
}

export async function fetchKrxChartData(codeInput = '005930', timeframeInput = 'day') {
  const code = VALID_CODES.has(codeInput) ? codeInput : '005930';
  const timeframe = VALID_TIMEFRAMES.has(timeframeInput) ? timeframeInput : 'day';
  const isIndex = code === 'KPI200';

  if (timeframe === 'day') {
    const url = isIndex
      ? 'https://api.stock.naver.com/chart/domestic/index/KPI200?periodType=dayCandle'
      : `https://api.stock.naver.com/chart/domestic/item/${code}?periodType=dayCandle`;
    const res = await fetch(url, { headers: NAVER_HEADERS, signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      throw new Error(`Naver domestic day chart HTTP error: ${res.status}`);
    }
    const json = await res.json();
    const rawList = Array.isArray(json?.priceInfos) ? json.priceInfos : [];
    const parsed = rawList
      .map((p) => {
        const close = Number(p.closePrice ?? 0);
        const open = Number(p.openPrice ?? close);
        const high = Number(p.highPrice ?? Math.max(open, close));
        const low = Number(p.lowPrice ?? Math.min(open, close));
        const rawTime = String(p.localDate ?? '');
        return {
          time: rawTime,
          label: formatDayLabel(rawTime),
          open,
          high,
          low,
          close,
          volume: Number(p.accumulatedTradingVolume ?? 0),
        };
      })
      .filter((c) => c.close > 0);

    const withMa = attachMovingAverages(parsed);
    const candles = withMa.slice(-42);
    const latest = candles[candles.length - 1] || null;

    return {
      ok: true,
      code,
      timeframe,
      latestPrice: latest?.close ?? 0,
      ma5: latest?.ma5 ?? null,
      ma20: latest?.ma20 ?? null,
      candles,
      updatedAt: new Date().toISOString(),
    };
  }

  const url = isIndex
    ? 'https://api.stock.naver.com/chart/domestic/index/KPI200/minute'
    : `https://api.stock.naver.com/chart/domestic/item/${code}/minute`;
  const res = await fetch(url, { headers: NAVER_HEADERS, signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    throw new Error(`Naver domestic minute chart HTTP error: ${res.status}`);
  }
  const rawList = await res.json();
  const list = Array.isArray(rawList) ? rawList : [];

  const parsedMinute = list
    .map((p) => {
      const close = Number(p.currentPrice ?? p.closePrice ?? 0);
      const open = Number(p.openPrice ?? close);
      const high = Number(p.highPrice ?? Math.max(open, close));
      const low = Number(p.lowPrice ?? Math.min(open, close));
      const rawTime = String(p.localDateTime ?? '');
      return {
        time: rawTime,
        label: formatMinuteLabel(rawTime),
        open,
        high,
        low,
        close,
        volume: Number(p.accumulatedTradingVolume ?? 0),
      };
    })
    .filter((c) => c.close > 0);

  const series = timeframe === '5m' ? aggregateFiveMinuteCandles(parsedMinute) : parsedMinute;
  const withMa = attachMovingAverages(series);
  const candles = withMa.slice(-42);
  const latest = candles[candles.length - 1] || null;

  return {
    ok: true,
    code,
    timeframe,
    latestPrice: latest?.close ?? 0,
    ma5: latest?.ma5 ?? null,
    ma20: latest?.ma20 ?? null,
    candles,
    updatedAt: new Date().toISOString(),
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=10');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const code = typeof req.query?.code === 'string' ? req.query.code : '005930';
    const timeframe = typeof req.query?.timeframe === 'string' ? req.query.timeframe : 'day';
    const payload = await fetchKrxChartData(code, timeframe);
    return res.status(200).json(payload);
  } catch (err) {
    console.error('[api/krx-chart] error:', err);
    return res.status(502).json({
      ok: false,
      error: '국내 증시 캔들 차트 데이터를 불러오지 못했습니다.',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
