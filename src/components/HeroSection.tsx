import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Download, ShieldCheck, TrendingDown, TrendingUp } from 'lucide-react';
import type { NdxChartPoint, NdxChartResponse, NdxPeriod } from '../types/market';
import { EditableImage } from './EditableImage';
import { EditableText } from './EditableText';

interface HeroSectionProps {
  onOpenDownload: () => void;
  onOpenGuide: () => void;
}

const PERIOD_TABS: Array<{ key: NdxPeriod; label: string }> = [
  { key: 'day', label: '1D' },
  { key: 'week', label: '1주' },
  { key: 'month', label: '1M' },
  { key: 'year', label: '1Y' },
];

export const HeroSection: React.FC<HeroSectionProps> = ({ onOpenDownload, onOpenGuide }) => {
  const [period, setPeriod] = useState<NdxPeriod>('month');
  const [chartData, setChartData] = useState<NdxChartResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const loadChart = useCallback(async (targetPeriod: NdxPeriod) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/ndx-chart?period=${targetPeriod}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: NdxChartResponse = await res.json();
      if (!json.ok || !Array.isArray(json.points)) {
        throw new Error('차트 응답 형식 오류');
      }
      setChartData(json);
      setHoverIdx(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : '차트 데이터를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChart(period);
    const interval = window.setInterval(() => {
      loadChart(period);
    }, 30000);
    return () => window.clearInterval(interval);
  }, [period, loadChart]);

  const points: NdxChartPoint[] = chartData?.points ?? [];

  const geometry = useMemo(() => {
    if (points.length === 0) return null;
    const width = 560;
    const height = 220;
    const padX = 12;
    const padY = 18;
    const prices = points.map((p) => p.price);
    const minVal = Math.min(...prices);
    const maxVal = Math.max(...prices);
    const range = maxVal - minVal || 1;

    const coords = points.map((pt, i) => {
      const x =
        points.length === 1
          ? width / 2
          : padX + (i / (points.length - 1)) * (width - padX * 2);
      const y = height - padY - ((pt.price - minVal) / range) * (height - padY * 2);
      return { x, y, pt };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(2)} ${c.y.toFixed(2)}`)
      .join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${height} L ${coords[0].x.toFixed(2)} ${height} Z`;

    return { width, height, minVal, maxVal, coords, linePath, areaPath };
  }, [points]);

  const activePoint =
    hoverIdx !== null && geometry && geometry.coords[hoverIdx]
      ? geometry.coords[hoverIdx]
      : null;

  const displayPrice = activePoint
    ? activePoint.pt.price
    : chartData?.latestPrice ?? 0;

  const isPositive = (chartData?.change ?? 0) >= 0;

  const handlePointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!geometry || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * geometry.width;
    let closest = 0;
    let minDist = Infinity;
    for (let i = 0; i < geometry.coords.length; i++) {
      const d = Math.abs(geometry.coords[i].x - relX);
      if (d < minDist) {
        minDist = d;
        closest = i;
      }
    }
    setHoverIdx(closest);
  };

  return (
    <section className="bg-[#063729] text-white py-10 lg:py-12 border-b border-white/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Column: NASDAQ 100 LIVE Interactive Chart Card */}
          <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl bg-[#04281E] border border-white/12 p-5 sm:p-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#10B981]" aria-hidden="true" />
                  <h2 className="text-sm font-bold tracking-wide text-white whitespace-nowrap">
                    NASDAQ 100 LIVE
                  </h2>
                  <span className="text-xs text-white/55 font-mono whitespace-nowrap">NDX</span>
                </div>

                <div
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-white/5 border border-white/10"
                  role="tablist"
                  aria-label="NASDAQ 100 차트 기간 선택"
                >
                  {PERIOD_TABS.map((tab) => {
                    const active = period === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setPeriod(tab.key)}
                        className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#10B981] text-[#04281E]'
                            : 'text-white/75 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
                <div>
                  <div className="text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight text-white">
                    {displayPrice > 0
                      ? displayPrice.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })
                      : '--,---.--'}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs font-mono tabular-nums">
                    {chartData ? (
                      <>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            isPositive ? 'text-[#10B981]' : 'text-[#F87171]'
                          }`}
                        >
                          {isPositive ? (
                            <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {isPositive ? '+' : ''}
                          {chartData.change.toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{' '}
                          ({isPositive ? '+' : ''}
                          {chartData.changeRate.toFixed(2)}%)
                        </span>
                        <span className="text-white/45">·</span>
                        <span className="text-white/65">
                          {activePoint
                            ? activePoint.pt.label
                            : `${PERIOD_TABS.find((t) => t.key === period)?.label} 기준`}
                        </span>
                      </>
                    ) : (
                      <span className="text-white/55">실시간 지수 수신 중</span>
                    )}
                  </div>
                </div>

                {geometry && (
                  <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-white/70">
                    <div>
                      <span className="text-white/45 mr-1.5">고</span>
                      <span className="text-white font-medium">
                        {geometry.maxVal.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div>
                      <span className="text-white/45 mr-1.5">저</span>
                      <span className="text-white font-medium">
                        {geometry.minVal.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="relative w-full h-[220px] rounded-xl bg-[#031F17] border border-white/8 overflow-hidden">
              {loading && !chartData ? (
                <div className="h-full flex items-center justify-center text-xs text-white/60">
                  NASDAQ 100 실시간 차트 데이터를 불러오는 중입니다...
                </div>
              ) : error && !chartData ? (
                <div className="h-full flex flex-col items-center justify-center gap-2 text-xs text-white/65 px-4 text-center">
                  <span>{error}</span>
                  <button
                    type="button"
                    onClick={() => loadChart(period)}
                    className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/15 text-white font-medium cursor-pointer"
                  >
                    다시 시도
                  </button>
                </div>
              ) : geometry ? (
                <svg
                  ref={svgRef}
                  viewBox={`0 0 ${geometry.width} ${geometry.height}`}
                  className="w-full h-full cursor-crosshair select-none"
                  preserveAspectRatio="none"
                  onMouseMove={handlePointerMove}
                  onMouseLeave={() => setHoverIdx(null)}
                  role="img"
                  aria-label="NASDAQ 100 실시간 추이 차트"
                >
                  <defs>
                    <linearGradient id="ndxAreaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.34" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {[0.25, 0.5, 0.75].map((ratio) => (
                    <line
                      key={ratio}
                      x1="0"
                      y1={geometry.height * ratio}
                      x2={geometry.width}
                      y2={geometry.height * ratio}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="4 4"
                    />
                  ))}

                  <path d={geometry.areaPath} fill="url(#ndxAreaFill)" />
                  <path
                    d={geometry.linePath}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {activePoint && (
                    <g>
                      <line
                        x1={activePoint.x}
                        y1={0}
                        x2={activePoint.x}
                        y2={geometry.height}
                        stroke="rgba(255,255,255,0.28)"
                        strokeDasharray="3 3"
                      />
                      <circle
                        cx={activePoint.x}
                        cy={activePoint.y}
                        r="5"
                        fill="#10B981"
                        stroke="#031F17"
                        strokeWidth="2"
                      />
                    </g>
                  )}
                </svg>
              ) : null}
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-white/50 tabular-nums">
              <span>{points[0]?.label || '-'}</span>
              <span>실시간 NASDAQ 100 (.NDX) 연동</span>
              <span>{points[points.length - 1]?.label || '-'}</span>
            </div>
          </div>

          {/* Right Column: Editable Headline, Subcopy, Editable Official Emblem Slot & 2 CTAs */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-6 py-1">
            <div>
              <EditableText
                id="hero_kicker"
                as="p"
                defaultText="GLOBAL DERIVATIVES"
                className="text-xs font-bold tracking-[0.18em] text-[#34D399] uppercase mb-3"
              />
              <EditableText
                id="hero_title"
                as="h1"
                defaultText="세계 시장을 움직이는 가장 빠른 거래의 시작"
                className="text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.2] tracking-tight text-white [text-wrap:balance] max-w-xl"
              />
              <EditableText
                id="hero_subtitle"
                as="p"
                defaultText="그린 증권(GREEN SECURITIES)은 0.008초 초고속 주문 체결 인프라와 글로벌 거래소 직결 유동성을 기반으로, 나스닥 100·S&P 500·원자재 선물부터 한국 코스피·코스닥 핵심 종목까지 가장 빠르고 투명한 트레이딩 환경을 제공합니다."
                className="mt-4 text-[15px] sm:text-base leading-relaxed text-white/80 max-w-xl"
              />
            </div>

            {/* Official Partnership Emblem Image Slot */}
            <div className="-mx-4 sm:mx-0 flex flex-col sm:flex-row sm:items-center gap-0 sm:gap-5 p-0 sm:p-4 rounded-none sm:rounded-xl bg-white/[0.04] border-y sm:border border-white/12 overflow-hidden">
              <div className="w-full h-48 sm:w-22 sm:h-22 rounded-none sm:rounded-xl overflow-hidden shrink-0 bg-[#05291E] sm:bg-[#04281E] border-b sm:border border-white/15 flex items-center justify-center">
                <EditableImage
                  slotId="hero_emblem"
                  defaultSrc="/src/assets/images/official_partnership_emblem_1796653228050.jpg"
                  alt="그린 증권 글로벌 파생상품 공식 협약 엠블럼"
                  className="w-full h-full object-contain sm:object-cover"
                  fallback={<ShieldCheck className="w-9 h-9 text-[#10B981]" aria-hidden="true" />}
                />
              </div>
              <div className="min-w-0 p-4 sm:p-0">
                <EditableText
                  id="hero_emblem_label"
                  as="p"
                  defaultText="공식 협약 엠블럼 · INSTITUTIONAL ALLIANCE"
                  className="text-xs font-semibold text-[#34D399] tracking-wide"
                />
                <EditableText
                  id="hero_emblem_title"
                  as="p"
                  defaultText="글로벌 파생상품 유동성 공급 및 실시간 시세 공식 제휴 인증"
                  className="mt-1 text-sm sm:text-[15px] font-semibold text-white leading-snug"
                />
                <EditableText
                  id="hero_emblem_desc"
                  as="p"
                  defaultText="CME · NASDAQ · NYMEX · KRX 직결 시세 연동 및 고객 예탁금 분리 보관 체계 준수"
                  className="mt-1 text-xs text-white/65"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenGuide}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-white/8 hover:bg-white/14 border border-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
                <span>설치 가이드</span>
              </button>
              <button
                type="button"
                onClick={onOpenDownload}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold text-white bg-[#10B981] hover:bg-[#059669] active:scale-[0.99] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-[#10B981]/20"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>HTS다운로드</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
