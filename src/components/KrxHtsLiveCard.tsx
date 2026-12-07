import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import type {
  KrxCandlePoint,
  KrxCandleTimeframe,
  KrxChartResponse,
  KrxQuote,
} from '../types/market';

interface KrxHtsLiveCardProps {
  kospiFeatured: KrxQuote[];
  kospiIndex: KrxQuote | null;
  kosdaqIndex: KrxQuote | null;
  kpi200Index: KrxQuote | null;
  semiconductorIndex: KrxQuote | null;
  kospi200Futures: KrxQuote | null;
}

function getTickSize(code: string, price: number): number {
  if (code === 'KPI200') return 0.05;
  if (price < 2000) return 1;
  if (price < 5000) return 5;
  if (price < 20000) return 10;
  if (price < 50000) return 50;
  if (price < 200000) return 100;
  if (price < 500000) return 500;
  return 1000;
}

function formatPriceByCode(code: string, val: number): string {
  if (!Number.isFinite(val)) return '-';
  if (code === 'KPI200') {
    return val.toLocaleString('ko-KR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return Math.round(val).toLocaleString('ko-KR');
}

function formatUnitPrice(code: string, val: number): string {
  const formatted = formatPriceByCode(code, val);
  return code === 'KPI200' ? `${formatted}pt` : `${formatted}원`;
}

function formatVolumeCompact(vol: number): string {
  if (!Number.isFinite(vol) || vol <= 0) return '0';
  if (vol >= 1000000) return `${(vol / 1000000).toFixed(1)}M`;
  if (vol >= 1000) return `${(vol / 1000).toFixed(0)}K`;
  return String(vol);
}

export const KrxHtsLiveCard: React.FC<KrxHtsLiveCardProps> = ({
  kospiFeatured,
  kospiIndex,
  kosdaqIndex,
  kpi200Index,
  semiconductorIndex,
  kospi200Futures,
}) => {
  const watchlist = useMemo<KrxQuote[]>(() => {
    const items = [...kospiFeatured];
    if (kospi200Futures) {
      items.push(kospi200Futures);
    }
    return items;
  }, [kospiFeatured, kospi200Futures]);

  const [selectedCode, setSelectedCode] = useState<string>('005930');
  const [timeframe, setTimeframe] = useState<KrxCandleTimeframe>('1m');
  const [chartData, setChartData] = useState<KrxChartResponse | null>(null);
  const [chartLoading, setChartLoading] = useState<boolean>(true);
  const [chartError, setChartError] = useState<string | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [selectedOrderPrice, setSelectedOrderPrice] = useState<number | null>(null);
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);

  const activeStock = useMemo(() => {
    return watchlist.find((item) => item.code === selectedCode) || watchlist[0] || null;
  }, [watchlist, selectedCode]);

  const activeCode = activeStock?.code || selectedCode;

  const fetchCandles = useCallback(async (code: string, tf: KrxCandleTimeframe) => {
    setChartLoading(true);
    setChartError(null);
    try {
      const res = await fetch(
        `/api/krx-chart?code=${encodeURIComponent(code)}&timeframe=${encodeURIComponent(tf)}`,
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: KrxChartResponse = await res.json();
      if (!json.ok) throw new Error('Chart payload invalid');
      setChartData(json);
    } catch {
      setChartError('차트 데이터를 불러오지 못했습니다.');
    } finally {
      setChartLoading(false);
    }
  }, []);

  useEffect(() => {
    setHoverIdx(null);
    setSelectedOrderPrice(null);
    fetchCandles(activeCode, timeframe);
  }, [activeCode, timeframe, fetchCandles]);

  // Auto-refresh active candle chart every 15 seconds for live updates
  useEffect(() => {
    const timer = window.setInterval(() => {
      fetchCandles(activeCode, timeframe);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [activeCode, timeframe, fetchCandles]);

  const candles: KrxCandlePoint[] = chartData?.candles ?? [];
  const hoveredCandle =
    hoverIdx !== null && hoverIdx >= 0 && hoverIdx < candles.length ? candles[hoverIdx] : null;
  const latestCandle = candles.length > 0 ? candles[candles.length - 1] : null;
  const displayCandle = hoveredCandle || latestCandle;

  const livePrice = activeStock?.price || latestCandle?.close || 0;
  const effectiveOrderPrice = selectedOrderPrice && selectedOrderPrice > 0 ? selectedOrderPrice : livePrice;

  // Build 3-level ask + current + 3-level bid KRX order book
  const orderBook = useMemo(() => {
    const base = livePrice;
    if (base <= 0) return { asks: [], bids: [], maxVol: 1 };
    const tick = getTickSize(activeCode, base);
    const seed = Math.round(base * (activeCode === 'KPI200' ? 100 : 1));

    const asks = [3, 2, 1].map((step) => {
      const rawPrice = base + step * tick;
      const price = activeCode === 'KPI200' ? Number(rawPrice.toFixed(2)) : Math.round(rawPrice);
      const volume = Math.round(140 + ((seed + step * 179) % 820));
      return { price, volume };
    });

    const bids = [1, 2, 3].map((step) => {
      const rawPrice = Math.max(tick, base - step * tick);
      const price = activeCode === 'KPI200' ? Number(rawPrice.toFixed(2)) : Math.round(rawPrice);
      const volume = Math.round(160 + ((seed + step * 241) % 860));
      return { price, volume };
    });

    const maxVol = Math.max(...asks.map((a) => a.volume), ...bids.map((b) => b.volume), 1);
    return { asks, bids, maxVol };
  }, [activeCode, livePrice]);

  // SVG Candlestick Chart Geometry
  const chartGeometry = useMemo(() => {
    if (candles.length === 0) return null;

    const svgW = 600;
    const svgH = 290;
    const padL = 10;
    const padR = 70; // Space for right price axis + blue current price badge
    const padT = 12;
    const priceAreaH = 186;
    const volTop = padT + priceAreaH + 14;
    const volH = 52;
    const plotW = svgW - padL - padR;

    const prices: number[] = [];
    candles.forEach((c) => {
      prices.push(c.high, c.low);
      if (c.ma5 !== null) prices.push(c.ma5);
      if (c.ma20 !== null) prices.push(c.ma20);
    });
    if (livePrice > 0) prices.push(livePrice);

    let minP = Math.min(...prices);
    let maxP = Math.max(...prices);
    const span = maxP - minP || Math.max(minP * 0.01, 1);
    minP -= span * 0.08;
    maxP += span * 0.08;
    const rangeP = maxP - minP || 1;

    const maxVol = Math.max(...candles.map((c) => c.volume), 1);
    const stepX = plotW / candles.length;
    const candleW = Math.max(3, Math.min(9, stepX * 0.62));

    const yForPrice = (p: number) => padT + ((maxP - p) / rangeP) * priceAreaH;
    const xForIdx = (idx: number) => padL + idx * stepX + stepX / 2;

    const ma5Points: string[] = [];
    const ma20Points: string[] = [];

    const bars = candles.map((c, idx) => {
      const cx = xForIdx(idx);
      const yOpen = yForPrice(c.open);
      const yClose = yForPrice(c.close);
      const yHigh = yForPrice(c.high);
      const yLow = yForPrice(c.low);
      const isUp = c.close >= c.open;
      const bodyTop = Math.min(yOpen, yClose);
      const bodyH = Math.max(1.8, Math.abs(yClose - yOpen));
      const volBarH = Math.max(2, (c.volume / maxVol) * volH);
      const volY = volTop + volH - volBarH;

      if (c.ma5 !== null) ma5Points.push(`${cx.toFixed(1)},${yForPrice(c.ma5).toFixed(1)}`);
      if (c.ma20 !== null) ma20Points.push(`${cx.toFixed(1)},${yForPrice(c.ma20).toFixed(1)}`);

      return {
        idx,
        cx,
        candleW,
        yHigh,
        yLow,
        bodyTop,
        bodyH,
        isUp,
        volY,
        volBarH,
        label: c.label,
      };
    });

    const yGridTicks = [0.1, 0.35, 0.6, 0.85].map((ratio) => {
      const val = maxP - ratio * rangeP;
      return {
        y: padT + ratio * priceAreaH,
        label: formatPriceByCode(activeCode, val),
      };
    });

    const clampedLiveY = Math.max(
      padT + 9,
      Math.min(padT + priceAreaH - 9, yForPrice(livePrice > 0 ? livePrice : candles[candles.length - 1].close)),
    );

    const xTickIndices = [
      0,
      Math.floor(candles.length * 0.33),
      Math.floor(candles.length * 0.66),
      candles.length - 1,
    ];

    return {
      svgW,
      svgH,
      padL,
      padR,
      padT,
      priceAreaH,
      volTop,
      volH,
      plotW,
      stepX,
      bars,
      ma5Path: ma5Points.length > 1 ? `M ${ma5Points.join(' L ')}` : '',
      ma20Path: ma20Points.length > 1 ? `M ${ma20Points.join(' L ')}` : '',
      yGridTicks,
      clampedLiveY,
      xTickIndices,
    };
  }, [candles, livePrice, activeCode]);

  const handleMouseMoveChart = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!chartGeometry || candles.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * chartGeometry.svgW;
    const idx = Math.floor((relX - chartGeometry.padL) / chartGeometry.stepX);
    if (idx >= 0 && idx < candles.length) {
      setHoverIdx(idx);
    } else {
      setHoverIdx(null);
    }
  };

  const handleOrderSubmit = () => {
    if (!activeStock || effectiveOrderPrice <= 0) return;
    setOrderFeedback(
      `${activeStock.name} (${formatUnitPrice(activeCode, effectiveOrderPrice)}) 현금 매수 모의 주문이 접수되었습니다.`,
    );
    window.setTimeout(() => {
      setOrderFeedback((prev) =>
        prev && prev.includes(activeStock.name) ? null : prev,
      );
    }, 4500);
  };

  const topIndexBadges = [
    { key: 'KOSPI', label: 'KOSPI', quote: kospiIndex },
    { key: 'KOSDAQ', label: 'KOSDAQ', quote: kosdaqIndex },
    { key: 'KPI200', label: '선물200', quote: kpi200Index },
    { key: 'SEMI', label: '반도체', quote: semiconductorIndex },
  ];

  const isUp = activeStock?.direction === 'up';
  const isDown = activeStock?.direction === 'down';

  return (
    <div className="lg:col-span-8 rounded-2xl bg-white border border-slate-200 overflow-hidden flex flex-col">
      {/* 1. Top Live Index Strip */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          {topIndexBadges.map(({ key, label, quote }) => {
            const up = quote?.direction === 'up';
            const down = quote?.direction === 'down';
            return (
              <div
                key={key}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200/90 text-[11px] font-mono tabular-nums whitespace-nowrap"
              >
                <span className="font-sans font-bold text-slate-600">{label}</span>
                <span className="font-bold text-slate-900">
                  {quote ? quote.priceFormatted : '---'}
                </span>
                {quote && (
                  <span
                    className={`font-semibold ${
                      up ? 'text-rose-600' : down ? 'text-blue-600' : 'text-slate-500'
                    }`}
                  >
                    {up ? '▲' : down ? '▼' : ''}
                    {Math.abs(quote.changeRate).toFixed(2)}%
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-[#063729] whitespace-nowrap shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
          <span>KRX LIVE</span>
        </div>
      </div>

      {/* Main 2-Pane HTS Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* 2. Left Pane: Quote Header + Candlestick Chart + 4 KPI Boxes */}
        <div className="lg:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-4">
          {/* Stock Header */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  {activeStock ? activeStock.name : '삼성전자'}
                </h3>
                <span className="text-xs font-mono font-semibold text-slate-500">
                  {activeCode}
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  · {activeStock?.market || 'KOSPI'}
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-baseline gap-2.5 tabular-nums">
                <span className="text-2xl sm:text-3xl font-bold font-mono text-slate-900">
                  {activeStock ? formatUnitPrice(activeCode, activeStock.price) : '---'}
                </span>
                {activeStock && (
                  <span
                    className={`text-sm font-mono font-bold ${
                      isUp ? 'text-rose-600' : isDown ? 'text-blue-600' : 'text-slate-500'
                    }`}
                  >
                    {isUp ? '▲' : isDown ? '▼' : '-'}{' '}
                    {formatPriceByCode(activeCode, Math.abs(activeStock.change))} (
                    {activeStock.changeRate > 0 ? '+' : ''}
                    {activeStock.changeRate.toFixed(2)}%)
                  </span>
                )}
              </div>
            </div>

            {displayCandle && (
              <div className="hidden sm:flex items-center gap-2.5 text-[11px] font-mono tabular-nums text-slate-500">
                <span>시 {formatPriceByCode(activeCode, displayCandle.open)}</span>
                <span>고 {formatPriceByCode(activeCode, displayCandle.high)}</span>
                <span>저 {formatPriceByCode(activeCode, displayCandle.low)}</span>
                <span>종 {formatPriceByCode(activeCode, displayCandle.close)}</span>
              </div>
            )}
          </div>

          {/* Chart Control Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              <span className="font-sans font-bold text-slate-700">틱차트</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#F97316]">
                <span className="w-2 h-0.5 bg-[#F97316] inline-block" aria-hidden="true" />
                MA5{' '}
                {displayCandle?.ma5
                  ? formatPriceByCode(activeCode, displayCandle.ma5)
                  : '--'}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#2563EB]">
                <span className="w-2 h-0.5 bg-[#2563EB] inline-block" aria-hidden="true" />
                MA20{' '}
                {displayCandle?.ma20
                  ? formatPriceByCode(activeCode, displayCandle.ma20)
                  : '--'}
              </span>
            </div>

            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  { id: '1m', label: '1분' },
                  { id: '5m', label: '5분' },
                  { id: 'day', label: '일봉' },
                ] as const
              ).map((tab) => {
                const active = timeframe === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTimeframe(tab.id)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-[#063729] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Candlestick & Volume SVG Chart */}
          <div className="relative rounded-xl border border-slate-200/80 bg-[#FAFBFB] p-2">
            {chartLoading && candles.length === 0 ? (
              <div className="h-[250px] flex items-center justify-center text-xs text-slate-400">
                실시간 캔들 차트를 불러오는 중입니다...
              </div>
            ) : chartError && candles.length === 0 ? (
              <div className="h-[250px] flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
                <span>{chartError}</span>
                <button
                  type="button"
                  onClick={() => fetchCandles(activeCode, timeframe)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>다시 불러오기</span>
                </button>
              </div>
            ) : chartGeometry ? (
              <svg
                viewBox={`0 0 ${chartGeometry.svgW} ${chartGeometry.svgH}`}
                className="w-full h-[250px] select-none overflow-visible"
                onMouseMove={handleMouseMoveChart}
                onMouseLeave={() => setHoverIdx(null)}
                role="img"
                aria-label={`${activeStock?.name || activeCode} 실시간 캔들스틱 차트`}
              >
                {/* Horizontal Price Grid Lines */}
                {chartGeometry.yGridTicks.map((tick, idx) => (
                  <g key={idx}>
                    <line
                      x1={chartGeometry.padL}
                      y1={tick.y}
                      x2={chartGeometry.padL + chartGeometry.plotW}
                      y2={tick.y}
                      stroke="#E2E8F0"
                      strokeWidth="0.8"
                      strokeDasharray="2 2"
                    />
                    <text
                      x={chartGeometry.padL + chartGeometry.plotW + 6}
                      y={tick.y + 3}
                      fill="#64748B"
                      fontSize="9.5"
                      fontFamily="monospace"
                    >
                      {tick.label}
                    </text>
                  </g>
                ))}

                {/* Volume Section Divider */}
                <line
                  x1={chartGeometry.padL}
                  y1={chartGeometry.volTop - 6}
                  x2={chartGeometry.padL + chartGeometry.plotW}
                  y2={chartGeometry.volTop - 6}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />

                {/* Candlesticks + Volume Bars */}
                {chartGeometry.bars.map((bar) => {
                  const color = bar.isUp ? '#EF4444' : '#2563EB';
                  const isHovered = hoverIdx === bar.idx;
                  return (
                    <g key={bar.idx}>
                      {isHovered && (
                        <line
                          x1={bar.cx}
                          y1={chartGeometry.padT}
                          x2={bar.cx}
                          y2={chartGeometry.volTop + chartGeometry.volH}
                          stroke="#94A3B8"
                          strokeWidth="0.8"
                          strokeDasharray="2 2"
                        />
                      )}
                      {/* Wick */}
                      <line
                        x1={bar.cx}
                        y1={bar.yHigh}
                        x2={bar.cx}
                        y2={bar.yLow}
                        stroke={color}
                        strokeWidth="1.2"
                      />
                      {/* Candle Body */}
                      <rect
                        x={bar.cx - bar.candleW / 2}
                        y={bar.bodyTop}
                        width={bar.candleW}
                        height={bar.bodyH}
                        fill={color}
                        rx="0.6"
                      />
                      {/* Volume Bar */}
                      <rect
                        x={bar.cx - bar.candleW / 2}
                        y={bar.volY}
                        width={bar.candleW}
                        height={bar.volBarH}
                        fill={bar.isUp ? '#FCA5A5' : '#93C5FD'}
                        rx="0.5"
                      />
                    </g>
                  );
                })}

                {/* MA20 Blue Line */}
                {chartGeometry.ma20Path && (
                  <path
                    d={chartGeometry.ma20Path}
                    fill="none"
                    stroke="#2563EB"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}

                {/* MA5 Orange Line */}
                {chartGeometry.ma5Path && (
                  <path
                    d={chartGeometry.ma5Path}
                    fill="none"
                    stroke="#F97316"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}

                {/* Live Current Price Line + Blue Price Badge on Right Axis */}
                <line
                  x1={chartGeometry.padL}
                  y1={chartGeometry.clampedLiveY}
                  x2={chartGeometry.padL + chartGeometry.plotW}
                  y2={chartGeometry.clampedLiveY}
                  stroke="#2563EB"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <g transform={`translate(${chartGeometry.padL + chartGeometry.plotW + 2}, ${chartGeometry.clampedLiveY - 9})`}>
                  <rect
                    x="0"
                    y="0"
                    width={chartGeometry.padR - 4}
                    height="18"
                    rx="4"
                    fill="#2563EB"
                  />
                  <text
                    x={(chartGeometry.padR - 4) / 2}
                    y="12.5"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="9.5"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {formatPriceByCode(activeCode, livePrice)}
                  </text>
                </g>

                {/* X-Axis Time Labels */}
                {chartGeometry.xTickIndices.map((idx, pos) => {
                  const bar = chartGeometry.bars[idx];
                  if (!bar) return null;
                  return (
                    <text
                      key={`${pos}-${idx}`}
                      x={bar.cx}
                      y={chartGeometry.svgH - 4}
                      textAnchor={pos === 0 ? 'start' : pos === 3 ? 'end' : 'middle'}
                      fill="#64748B"
                      fontSize="9.5"
                      fontFamily="monospace"
                    >
                      {bar.label}
                    </text>
                  );
                })}
              </svg>
            ) : null}

            {/* Volume Mini Legend */}
            {displayCandle && (
              <div className="mt-1 px-1 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                <span>시간 {displayCandle.label}</span>
                <span>거래량 {formatVolumeCompact(displayCandle.volume)}</span>
              </div>
            )}
          </div>

          {/* 4 Summary KPI Boxes */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
            <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2">
              <div className="text-[11px] font-medium text-slate-500">거래대금</div>
              <div className="mt-0.5 text-xs sm:text-[13px] font-mono font-bold text-slate-900 truncate">
                {activeCode === 'KPI200'
                  ? activeStock?.tradingVolume !== '-'
                    ? `${activeStock?.tradingVolume}계약`
                    : '-'
                  : activeStock?.tradingValue || '-'}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2">
              <div className="text-[11px] font-medium text-slate-500">외인/기관</div>
              <div className="mt-0.5 text-xs font-mono font-bold text-slate-800 truncate">
                {activeStock?.foreignNet || '-'} / {activeStock?.organNet || '-'}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2">
              <div className="text-[11px] font-medium text-slate-500">금일 고가</div>
              <div className="mt-0.5 text-xs sm:text-[13px] font-mono font-bold text-rose-600 truncate">
                {activeStock?.highFormatted || '-'}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2">
              <div className="text-[11px] font-medium text-slate-500">금일 저가</div>
              <div className="mt-0.5 text-xs sm:text-[13px] font-mono font-bold text-blue-600 truncate">
                {activeStock?.lowFormatted || '-'}
              </div>
            </div>
          </div>
        </div>

        {/* 3. Right Pane: Watchlist + KRX 3+1+3 Order Book + Coral Red Order Button */}
        <div className="lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between gap-4 bg-white">
          <div className="space-y-4">
            {/* Watchlist (4 Real Rows) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-slate-800">국내 주요 관심종목</h4>
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#059669] text-[10px] font-bold">
                  실시간
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                {watchlist.map((item) => {
                  const selected = item.code === activeCode;
                  const itemUp = item.direction === 'up';
                  const itemDown = item.direction === 'down';
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setSelectedCode(item.code)}
                      className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                        selected ? 'bg-emerald-50/75' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-xs font-bold truncate ${
                              selected ? 'text-[#063729]' : 'text-slate-800'
                            }`}
                          >
                            {item.name}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {item.code}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                        <span className="text-xs font-bold text-slate-900">
                          {item.priceFormatted}
                        </span>
                        <span
                          className={`text-[11px] font-semibold w-14 text-right ${
                            itemUp
                              ? 'text-rose-600'
                              : itemDown
                                ? 'text-blue-600'
                                : 'text-slate-500'
                          }`}
                        >
                          {itemUp ? '▲' : itemDown ? '▼' : ''}
                          {Math.abs(item.changeRate).toFixed(2)}%
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* KRX Order Book (3 Ask + 1 Current + 3 Bid) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-slate-800">호가 (KRX)</h4>
                <span className="text-[11px] font-medium text-slate-400">잔량</span>
              </div>

              <div className="rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100 text-xs font-mono tabular-nums">
                {/* 3 Ask Levels (Blue) */}
                {orderBook.asks.map((ask) => {
                  const pct = Math.min(100, Math.round((ask.volume / orderBook.maxVol) * 100));
                  const isChosen = selectedOrderPrice === ask.price;
                  return (
                    <button
                      key={`ask-${ask.price}`}
                      type="button"
                      onClick={() => setSelectedOrderPrice(ask.price)}
                      className={`w-full px-3 py-1.5 grid grid-cols-2 items-center transition-colors cursor-pointer ${
                        isChosen ? 'bg-blue-50/90 ring-1 ring-inset ring-blue-400' : 'hover:bg-blue-50/40'
                      }`}
                    >
                      <span className="text-left font-bold text-blue-600">
                        {formatPriceByCode(activeCode, ask.price)}
                      </span>
                      <div className="relative flex items-center justify-end h-5">
                        <div
                          className="absolute right-0 top-0.5 bottom-0.5 bg-blue-100/85 rounded-xs"
                          style={{ width: `${pct}%` }}
                        />
                        <span className="relative z-10 pr-1 text-[11px] text-slate-700">
                          {ask.volume.toLocaleString('ko-KR')}
                        </span>
                      </div>
                    </button>
                  );
                })}

                {/* Middle Current Price Row */}
                <button
                  type="button"
                  onClick={() => setSelectedOrderPrice(null)}
                  className="w-full px-3 py-2 grid grid-cols-2 items-center bg-slate-100/90 border-y border-slate-300 cursor-pointer hover:bg-slate-100"
                >
                  <span
                    className={`text-left font-bold ${
                      isUp ? 'text-rose-600' : isDown ? 'text-blue-600' : 'text-slate-900'
                    }`}
                  >
                    {formatPriceByCode(activeCode, livePrice)}
                  </span>
                  <span className="text-right text-[11px] font-sans font-bold text-slate-600">
                    현재가
                  </span>
                </button>

                {/* 3 Bid Levels (Red) */}
                {orderBook.bids.map((bid) => {
                  const pct = Math.min(100, Math.round((bid.volume / orderBook.maxVol) * 100));
                  const isChosen = selectedOrderPrice === bid.price;
                  return (
                    <button
                      key={`bid-${bid.price}`}
                      type="button"
                      onClick={() => setSelectedOrderPrice(bid.price)}
                      className={`w-full px-3 py-1.5 grid grid-cols-2 items-center transition-colors cursor-pointer ${
                        isChosen ? 'bg-rose-50/90 ring-1 ring-inset ring-rose-400' : 'hover:bg-rose-50/40'
                      }`}
                    >
                      <span className="text-left font-bold text-rose-600">
                        {formatPriceByCode(activeCode, bid.price)}
                      </span>
                      <div className="relative flex items-center justify-end h-5">
                        <div
                          className="absolute right-0 top-0.5 bottom-0.5 bg-rose-100/85 rounded-xs"
                          style={{ width: `${pct}%` }}
                        />
                        <span className="relative z-10 pr-1 text-[11px] text-slate-700">
                          {bid.volume.toLocaleString('ko-KR')}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Coral Red Order Button + Inline Execution Receipt */}
          <div className="space-y-2 pt-1">
            {orderFeedback && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-[#063729]">
                <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
                <span className="truncate">{orderFeedback}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleOrderSubmit}
              disabled={!activeStock || effectiveOrderPrice <= 0}
              className="w-full py-3 px-4 rounded-xl bg-[#F43F5E] hover:bg-[#E11D48] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 tabular-nums whitespace-nowrap"
            >
              현금 매수 주문 ({formatUnitPrice(activeCode, effectiveOrderPrice)})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
