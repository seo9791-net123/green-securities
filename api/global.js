const NAVER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Referer: 'https://finance.naver.com/',
  Accept: 'application/json, text/plain, */*',
};

const NASDAQ_TOP10 = [
  { reutersCode: 'NVDA.O', symbol: 'NVDA', nameKr: '엔비디아' },
  { reutersCode: 'AAPL.O', symbol: 'AAPL', nameKr: '애플' },
  { reutersCode: 'MSFT.O', symbol: 'MSFT', nameKr: '마이크로소프트' },
  { reutersCode: 'AMZN.O', symbol: 'AMZN', nameKr: '아마존' },
  { reutersCode: 'META.O', symbol: 'META', nameKr: '메타' },
  { reutersCode: 'GOOGL.O', symbol: 'GOOGL', nameKr: '알파벳 A' },
  { reutersCode: 'AVGO.O', symbol: 'AVGO', nameKr: '브로드컴' },
  { reutersCode: 'TSLA.O', symbol: 'TSLA', nameKr: '테슬라' },
  { reutersCode: 'COST.O', symbol: 'COST', nameKr: '코스트코' },
  { reutersCode: 'NFLX.O', symbol: 'NFLX', nameKr: '넷플릭스' },
];

const BENCHMARK_ETFS = [
  { reutersCode: 'QQQ.O', id: 'nasdaq100', name: '나스닥 100', subtitle: 'QQQ × 40.2', multiplier: 40.2, unit: 'pt', decimals: 2 },
  { reutersCode: 'SPY', id: 'sp500', name: 'S&P 500', subtitle: 'SPY × 10.02', multiplier: 10.02, unit: 'pt', decimals: 2 },
  { reutersCode: 'USO', id: 'crudeoil', name: '크루드오일', subtitle: 'USO × 0.60 (WTI)', multiplier: 0.6, unit: '$', decimals: 2 },
  { reutersCode: 'GLD', id: 'gold', name: '골드', subtitle: 'GLD × 10.85', multiplier: 10.85, unit: '$', decimals: 2 },
];

function parseNumeric(val) {
  if (val === null || val === undefined) return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const cleaned = String(val).replace(/,/g, '').trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function fetchGlobalMarketData() {
  const allCodes = [
    ...NASDAQ_TOP10.map((s) => s.reutersCode),
    ...BENCHMARK_ETFS.map((e) => e.reutersCode),
  ];

  const url = `https://polling.finance.naver.com/api/realtime/worldstock/stock/${allCodes.join(',')}`;
  const res = await fetch(url, { headers: NAVER_HEADERS, signal: AbortSignal.timeout(8000) });

  if (!res.ok) {
    throw new Error(`Naver Worldstock API HTTP error: ${res.status}`);
  }

  const json = await res.json();
  const datas = Array.isArray(json?.datas) ? json.datas : [];
  const dataMap = new Map();
  for (const item of datas) {
    dataMap.set(item.reutersCode, item);
  }

  const nasdaqStocks = NASDAQ_TOP10.map((meta) => {
    const raw = dataMap.get(meta.reutersCode);
    const price = parseNumeric(raw?.closePrice);
    const change = parseNumeric(raw?.compareToPreviousClosePrice);
    const changeRate = parseNumeric(raw?.fluctuationsRatio);
    const dirName = raw?.compareToPreviousPrice?.name || '';
    const direction =
      dirName === 'RISING' || change > 0
        ? 'up'
        : dirName === 'FALLING' || change < 0
          ? 'down'
          : 'flat';

    return {
      symbol: meta.symbol,
      nameKr: meta.nameKr,
      price,
      change,
      changeRate,
      direction,
      marketStatus: raw?.marketStatus || 'CLOSE',
      overPrice: raw?.overMarketPriceInfo?.overPrice ? parseNumeric(raw.overMarketPriceInfo.overPrice) : null,
      overChangeRate: raw?.overMarketPriceInfo?.fluctuationsRatio ? parseNumeric(raw.overMarketPriceInfo.fluctuationsRatio) : null,
    };
  });

  const majorIndices = BENCHMARK_ETFS.map((meta) => {
    const raw = dataMap.get(meta.reutersCode);
    const etfPrice = parseNumeric(raw?.closePrice);
    const etfChange = parseNumeric(raw?.compareToPreviousClosePrice);
    const changeRate = parseNumeric(raw?.fluctuationsRatio);
    const scaledPrice = Number((etfPrice * meta.multiplier).toFixed(meta.decimals));
    const scaledChange = Number((etfChange * meta.multiplier).toFixed(meta.decimals));
    const dirName = raw?.compareToPreviousPrice?.name || '';
    const direction =
      dirName === 'RISING' || etfChange > 0
        ? 'up'
        : dirName === 'FALLING' || etfChange < 0
          ? 'down'
          : 'flat';

    return {
      id: meta.id,
      name: meta.name,
      subtitle: meta.subtitle,
      etfSymbol: raw?.symbolCode || meta.reutersCode,
      etfPrice,
      price: scaledPrice,
      change: scaledChange,
      changeRate,
      unit: meta.unit,
      direction,
      localTradedAt: raw?.localTradedAt || new Date().toISOString(),
    };
  });

  return {
    ok: true,
    source: 'naver-worldstock',
    updatedAt: new Date().toISOString(),
    nasdaqStocks,
    majorIndices,
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=10');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const payload = await fetchGlobalMarketData();
    return res.status(200).json(payload);
  } catch (err) {
    console.error('[api/global] error:', err);
    return res.status(502).json({
      ok: false,
      error: '글로벌 시세 데이터를 불러오지 못했습니다.',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
