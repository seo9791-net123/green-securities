export type PriceDirection = 'up' | 'down' | 'flat';

export interface KrxQuote {
  code: string;
  name: string;
  market: string;
  price: number;
  priceFormatted: string;
  change: number;
  changeFormatted: string;
  changeRate: number;
  changeRateFormatted: string;
  open: number;
  high: number;
  low: number;
  highFormatted: string;
  lowFormatted: string;
  tradingVolume: string;
  tradingValue: string;
  marketStatus: string;
  localTradedAt: string;
  direction: PriceDirection;
  foreignNet?: string;
  organNet?: string;
}

export interface KrxResponse {
  ok: boolean;
  source: string;
  updatedAt: string;
  indices: {
    KOSPI: KrxQuote | null;
    KOSDAQ: KrxQuote | null;
    KPI200?: KrxQuote | null;
    SEMICONDUCTOR?: KrxQuote | null;
  };
  kospi200Futures?: KrxQuote | null;
  kospiFeatured: KrxQuote[];
  kosdaqTop10: KrxQuote[];
}

export type KrxCandleTimeframe = '1m' | '5m' | 'day';

export interface KrxCandlePoint {
  time: string;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  ma5: number | null;
  ma20: number | null;
}

export interface KrxChartResponse {
  ok: boolean;
  code: string;
  timeframe: KrxCandleTimeframe;
  latestPrice: number;
  ma5: number | null;
  ma20: number | null;
  candles: KrxCandlePoint[];
  updatedAt: string;
}

export interface NasdaqStockQuote {
  symbol: string;
  nameKr: string;
  price: number;
  change: number;
  changeRate: number;
  direction: PriceDirection;
  marketStatus: string;
  overPrice: number | null;
  overChangeRate: number | null;
}

export interface MajorIndexQuote {
  id: string;
  name: string;
  subtitle: string;
  etfSymbol: string;
  etfPrice: number;
  price: number;
  change: number;
  changeRate: number;
  unit: string;
  direction: PriceDirection;
  localTradedAt: string;
}

export interface GlobalMarketResponse {
  ok: boolean;
  source: string;
  updatedAt: string;
  nasdaqStocks: NasdaqStockQuote[];
  majorIndices: MajorIndexQuote[];
}

export type NdxPeriod = 'day' | 'week' | 'month' | 'year';

export interface NdxChartPoint {
  time: string;
  label: string;
  price: number;
  open: number;
  high: number;
  low: number;
  volume: number;
}

export interface NdxChartResponse {
  ok: boolean;
  code: string;
  period: NdxPeriod;
  marketStatus: string;
  latestPrice: number;
  basePrice: number;
  change: number;
  changeRate: number;
  points: NdxChartPoint[];
  updatedAt: string;
}

export interface GlobalProductItem {
  code: string;
  name: string;
  exchange: string;
  category: string;
  tickSize: string;
  tickValue: string;
  tradingHours: string;
  marginBasis: string;
  summary: string;
}

export interface EventTierRow {
  grade: string;
  condition: string;
  benefit: string;
  limit: string;
}

export interface EventItem {
  id: string;
  category: string;
  period: string;
  title: string;
  summary: string;
  image: string;
  detailImages?: string[];
  fullDescription: string[];
  tiers: EventTierRow[];
  caution: string;
}

export interface NoticeItem {
  id: string;
  category: string;
  date: string;
  title: string;
  content: string;
}

export interface SiteSettingsData {
  siteId: string;
  version: string;
  logoUrl?: string;
  faviconUrl?: string;
  htsDownloadPath: string;
  joinCode: string;
  textOverrides: Record<string, string>;
  imageOverrides: Record<string, string>;
  events: EventItem[];
  updatedAt: string;
}

export interface VisitorLogRecord {
  id: string;
  siteId: string;
  date: string;
  timeFormatted: string;
  ip: string;
  country?: string;
  city?: string;
  locationDisplay: string;
  deviceBrowser: string;
  referrer: string;
  createdAtMs: number;
}

export interface InquiryRecord {
  id: string;
  siteId: string;
  name: string;
  contact: string;
  category: string;
  message: string;
  status: 'pending' | 'completed';
  createdAtText: string;
  createdAtMs: number;
}
