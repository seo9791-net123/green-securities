const NAVER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Referer: 'https://finance.naver.com/',
  Accept: 'application/json, text/plain, */*',
};

const KOSPI_FEATURED_CODES = ['005930', '000660', '005380'];
const SEMICONDUCTOR_ETF_CODE = '091160'; // KODEX 반도체 (실시간 KRX 반도체 섹터 지수 연동)

const KOSDAQ_TOP10_META = [
  { code: '196170', fallbackName: '알테오젠' },
  { code: '247540', fallbackName: '에코프로비엠' },
  { code: '086520', fallbackName: '에코프로' },
  { code: '028300', fallbackName: 'HLB' },
  { code: '141080', fallbackName: '리가켐바이오' },
  { code: '145020', fallbackName: '휴젤' },
  { code: '000250', fallbackName: '삼천당제약' },
  { code: '277810', fallbackName: '레인보우로보틱스' },
  { code: '214150', fallbackName: '클래시스' },
  { code: '348370', fallbackName: '엔켐' },
];

const STOCK_CODES = [
  ...KOSPI_FEATURED_CODES,
  SEMICONDUCTOR_ETF_CODE,
  ...KOSDAQ_TOP10_META.map((item) => item.code),
];

function parseNumeric(val) {
  if (val === null || val === undefined) return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const cleaned = String(val).replace(/,/g, '').trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatCompactQuant(rawStr) {
  if (!rawStr) return '-';
  const cleaned = String(rawStr).replace(/,/g, '').trim();
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return String(rawStr);
  const sign = num > 0 ? '+' : num < 0 ? '-' : '';
  const abs = Math.abs(num);
  if (abs >= 10000) {
    return `${sign}${(abs / 10000).toFixed(1)}만`;
  }
  return `${sign}${abs.toLocaleString('ko-KR')}`;
}

async function fetchInvestorTrend(code) {
  try {
    const res = await fetch(`https://m.stock.naver.com/api/stock/${code}/integration`, {
      headers: NAVER_HEADERS,
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const latest = Array.isArray(json?.dealTrendInfos) ? json.dealTrendInfos[0] : null;
    if (!latest) return null;
    return {
      foreignNet: formatCompactQuant(latest.foreignerPureBuyQuant),
      organNet: formatCompactQuant(latest.organPureBuyQuant),
    };
  } catch {
    return null;
  }
}

function normalizeNaverItem(item, fallbackName = '') {
  const directionCode = item?.compareToPreviousPrice?.code || '3';
  const directionName = item?.compareToPreviousPrice?.name || 'EVEN';
  const isRising =
    directionCode === '1' ||
    directionCode === '2' ||
    directionName === 'RISING' ||
    directionName === 'UPPER_LIMIT';
  const isFalling =
    directionCode === '4' ||
    directionCode === '5' ||
    directionName === 'FALLING' ||
    directionName === 'LOWER_LIMIT';

  const price = parseNumeric(item.closePriceRaw ?? item.closePrice);
  const rawChange = parseNumeric(
    item.compareToPreviousClosePriceRaw ?? item.compareToPreviousClosePrice,
  );
  const rawRate = parseNumeric(item.fluctuationsRatioRaw ?? item.fluctuationsRatio);

  const change = isFalling && rawChange > 0 ? -rawChange : rawChange;
  const changeRate = isFalling && rawRate > 0 ? -rawRate : rawRate;

  return {
    code: item.itemCode || item.symbolCode || '',
    name: item.stockName || fallbackName,
    market: item?.stockExchangeType?.name || 'KRX',
    price,
    priceFormatted: item.closePrice || price.toLocaleString('ko-KR'),
    change,
    changeFormatted: item.compareToPreviousClosePrice || String(change),
    changeRate,
    changeRateFormatted: item.fluctuationsRatio || String(changeRate),
    open: parseNumeric(item.openPriceRaw ?? item.openPrice),
    high: parseNumeric(item.highPriceRaw ?? item.highPrice),
    low: parseNumeric(item.lowPriceRaw ?? item.lowPrice),
    highFormatted: item.highPrice || '-',
    lowFormatted: item.lowPrice || '-',
    tradingVolume: item.accumulatedTradingVolume || '-',
    tradingValue: item.accumulatedTradingValue || '-',
    marketStatus: item.marketStatus || 'CLOSE',
    localTradedAt: item.localTradedAt || new Date().toISOString(),
    direction: isRising ? 'up' : isFalling ? 'down' : 'flat',
  };
}

export async function fetchKrxMarketData() {
  const indexUrl =
    'https://polling.finance.naver.com/api/realtime/domestic/index/KOSPI,KOSDAQ,KPI200';
  const stockUrl = `https://polling.finance.naver.com/api/realtime/domestic/stock/${STOCK_CODES.join(',')}`;

  const [indexRes, stockRes, ...trendResults] = await Promise.all([
    fetch(indexUrl, { headers: NAVER_HEADERS, signal: AbortSignal.timeout(8000) }),
    fetch(stockUrl, { headers: NAVER_HEADERS, signal: AbortSignal.timeout(8000) }),
    ...KOSPI_FEATURED_CODES.map((code) => fetchInvestorTrend(code)),
  ]);

  if (!indexRes.ok || !stockRes.ok) {
    throw new Error(
      `Naver Finance API HTTP error: index=${indexRes.status}, stock=${stockRes.status}`,
    );
  }

  const [indexJson, stockJson] = await Promise.all([indexRes.json(), stockRes.json()]);

  const indexDatas = Array.isArray(indexJson?.datas) ? indexJson.datas : [];
  const stockDatas = Array.isArray(stockJson?.datas) ? stockJson.datas : [];

  const indices = {};
  for (const item of indexDatas) {
    const normalized = normalizeNaverItem(item);
    indices[normalized.code] = normalized;
  }

  const stockMap = new Map();
  for (const item of stockDatas) {
    const normalized = normalizeNaverItem(item);
    stockMap.set(normalized.code, normalized);
  }

  const trendMap = new Map();
  KOSPI_FEATURED_CODES.forEach((code, idx) => {
    if (trendResults[idx]) {
      trendMap.set(code, trendResults[idx]);
    }
  });

  const kospiFeatured = KOSPI_FEATURED_CODES.map((code) => {
    const found = stockMap.get(code);
    const trend = trendMap.get(code);
    if (found) {
      return {
        ...found,
        foreignNet: trend?.foreignNet ?? '-',
        organNet: trend?.organNet ?? '-',
      };
    }
    const defaultNames = { '005930': '삼성전자', '000660': 'SK하이닉스', '005380': '현대차' };
    return {
      code,
      name: defaultNames[code] || code,
      market: 'KOSPI',
      price: 0,
      priceFormatted: '0',
      change: 0,
      changeFormatted: '0',
      changeRate: 0,
      changeRateFormatted: '0.00',
      open: 0,
      high: 0,
      low: 0,
      highFormatted: '-',
      lowFormatted: '-',
      tradingVolume: '-',
      tradingValue: '-',
      foreignNet: trend?.foreignNet ?? '-',
      organNet: trend?.organNet ?? '-',
      marketStatus: 'CLOSE',
      localTradedAt: new Date().toISOString(),
      direction: 'flat',
    };
  });

  const kosdaqTop10 = KOSDAQ_TOP10_META.map(({ code, fallbackName }) => {
    const found = stockMap.get(code);
    if (found) return found;
    return {
      code,
      name: fallbackName,
      market: 'KOSDAQ',
      price: 0,
      priceFormatted: '0',
      change: 0,
      changeFormatted: '0',
      changeRate: 0,
      changeRateFormatted: '0.00',
      open: 0,
      high: 0,
      low: 0,
      highFormatted: '-',
      lowFormatted: '-',
      tradingVolume: '-',
      tradingValue: '-',
      marketStatus: 'CLOSE',
      localTradedAt: new Date().toISOString(),
      direction: 'flat',
    };
  });

  const kpi200 = indices.KPI200 || null;
  const kospi200Futures = kpi200
    ? {
        ...kpi200,
        code: 'KPI200',
        name: '코스피200선물',
        market: 'KRX 200',
        foreignNet: '지수연동',
        organNet: '실시간',
      }
    : null;

  const semiconductorRaw = stockMap.get(SEMICONDUCTOR_ETF_CODE) || null;
  const semiconductorIndex = semiconductorRaw
    ? {
        ...semiconductorRaw,
        name: '반도체',
      }
    : null;

  return {
    ok: true,
    source: 'naver-finance',
    updatedAt: new Date().toISOString(),
    indices: {
      KOSPI: indices.KOSPI || null,
      KOSDAQ: indices.KOSDAQ || null,
      KPI200: kpi200,
      SEMICONDUCTOR: semiconductorIndex,
    },
    kospi200Futures,
    kospiFeatured,
    kosdaqTop10,
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=10');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const payload = await fetchKrxMarketData();
    return res.status(200).json(payload);
  } catch (err) {
    console.error('[api/krx] error:', err);
    return res.status(502).json({
      ok: false,
      error: '실시간 한국 증시 데이터를 불러오지 못했습니다.',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
