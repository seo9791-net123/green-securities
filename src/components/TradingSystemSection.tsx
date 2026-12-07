import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Download, Monitor, Shield, TrendingDown, TrendingUp, Zap } from 'lucide-react';
import type { KrxQuote } from '../types/market';
import { EditableImage } from './EditableImage';
import { EditableText } from './EditableText';

interface TradingSystemSectionProps {
  kospiFeatured: KrxQuote[];
  kospiIndex: KrxQuote | null;
  kosdaqIndex: KrxQuote | null;
  onOpenDownload: () => void;
}

interface OrderFill {
  id: string;
  time: string;
  stockName: string;
  side: 'buy' | 'sell';
  price: number;
  qty: number;
  total: number;
}

function getKrxTickSize(price: number): number {
  if (price < 2000) return 1;
  if (price < 5000) return 5;
  if (price < 20000) return 10;
  if (price < 50000) return 50;
  if (price < 200000) return 100;
  if (price < 500000) return 500;
  return 1000;
}

export const TradingSystemSection: React.FC<TradingSystemSectionProps> = ({
  kospiFeatured,
  kospiIndex,
  kosdaqIndex,
  onOpenDownload,
}) => {
  const [selectedCode, setSelectedCode] = useState<string>('005930');
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [orderPrice, setOrderPrice] = useState<number>(0);
  const [qty, setQty] = useState<number>(10);
  const [fills, setFills] = useState<OrderFill[]>([]);

  const activeStock = useMemo(() => {
    return (
      kospiFeatured.find((item) => item.code === selectedCode) ||
      kospiFeatured[0] ||
      null
    );
  }, [kospiFeatured, selectedCode]);

  useEffect(() => {
    if (activeStock && activeStock.price > 0) {
      setOrderPrice(activeStock.price);
    }
  }, [activeStock?.code, activeStock?.price]);

  const orderBook = useMemo(() => {
    const base = activeStock?.price || 0;
    if (base <= 0) return { asks: [], bids: [] };
    const tick = getKrxTickSize(base);

    const asks = [5, 4, 3, 2, 1].map((step) => ({
      price: base + step * tick,
      volume: Math.round(180 + ((base + step * 37) % 940)),
    }));
    const bids = [0, 1, 2, 3, 4].map((step) => ({
      price: Math.max(tick, base - step * tick),
      volume: Math.round(210 + ((base + step * 53) % 880)),
    }));

    return { asks, bids };
  }, [activeStock?.price]);

  const handleSubmitOrder = () => {
    if (!activeStock || orderPrice <= 0 || qty <= 0) return;
    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 8);
    const fill: OrderFill = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      time: timeStr,
      stockName: activeStock.name,
      side,
      price: orderPrice,
      qty,
      total: orderPrice * qty,
    };
    setFills((prev) => [fill, ...prev].slice(0, 3));
  };

  return (
    <section id="trading-system" className="py-14 lg:py-16 bg-[#F8FAF9]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-[#10B981] uppercase mb-2">
              TRADING SYSTEM
            </p>
            <EditableText
              id="trading_section_title"
              as="h2"
              defaultText="초고속 전용 HTS 및 실시간 한국 증시 주문 체험"
              className="text-2xl sm:text-3xl font-bold text-[#063729] tracking-tight [text-wrap:balance]"
            />
          </div>
          <EditableText
            id="trading_section_subtitle"
            as="p"
            defaultText="실제 KRX 실시간 호가 데이터와 동일한 주문 인터페이스로 그린 증권의 체결 반응 속도를 먼저 확인해 보세요."
            className="text-sm text-slate-600 max-w-md"
          />
        </div>

        {/* Main 2-Column Trading System Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Card: Dedicated HTS Intro Card (#063729) */}
          <div className="lg:col-span-5 rounded-2xl bg-[#063729] text-white p-6 sm:p-7 flex flex-col justify-between gap-6 border border-[#0A4A38]">
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="text-xs font-bold tracking-wider text-[#34D399] uppercase">
                  GREEN HTS PRO
                </span>
                <span className="text-xs text-white/65">Windows · macOS 지원</span>
              </div>
              <EditableText
                id="hts_card_title"
                as="h3"
                defaultText="그린 증권 전용 HTS"
                className="text-2xl font-bold tracking-tight text-white"
              />
              <EditableText
                id="hts_card_desc"
                as="p"
                defaultText="국내외 주요 선물·옵션과 한국 증시 종목을 한 화면에서 동시에 분석하고, 원클릭 호가 주문과 자동 손익절 기능으로 변동성 장세에서도 흔들림 없는 매매를 지원합니다."
                className="mt-3 text-sm leading-relaxed text-white/80"
              />

              <ul className="mt-5 space-y-2.5 text-sm text-white/90">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
                  <EditableText
                    id="hts_feat_1"
                    as="span"
                    defaultText="다중 모니터 최적화 차트 · 80여 종 보조지표 기본 탑재"
                  />
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
                  <EditableText
                    id="hts_feat_2"
                    as="span"
                    defaultText="호가창 원클릭 지정가·시장가·MIT 예약 주문 지원"
                  />
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
                  <EditableText
                    id="hts_feat_3"
                    as="span"
                    defaultText="가입코드 인증 후 즉시 설치 및 본사 안전 승인 연동"
                  />
                </li>
              </ul>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={onOpenDownload}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white bg-[#10B981] hover:bg-[#059669] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>HTS다운로드</span>
                </button>
              </div>
            </div>

            {/* Trading Desk Image with aspect-video w-full object-cover & CMS EditableImage */}
            <div className="aspect-video w-full rounded-xl overflow-hidden border border-white/15 bg-[#04281E]">
              <EditableImage
                slotId="hts_trading_desk"
                defaultSrc="/src/assets/images/hts_trading_desk_1796653228922.jpg"
                alt="그린 증권 전용 HTS 멀티 모니터 트레이딩 데스크"
                className="aspect-video w-full object-cover block"
                fallback={
                  <div className="aspect-video w-full flex flex-col items-center justify-center gap-2 text-white/70">
                    <Monitor className="w-8 h-8 text-[#10B981]" aria-hidden="true" />
                    <span className="text-xs font-medium">그린 증권 전용 멀티 차트 HTS 데스크</span>
                  </div>
                }
              />
            </div>
          </div>

          {/* Right Card: Real-Time KRX LIVE Mock Trading UI */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#10B981]" aria-hidden="true" />
                  <h3 className="text-base font-bold text-[#063729]">KRX LIVE 모의 주문창</h3>
                  <span className="text-xs text-slate-400">·</span>
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    {kospiIndex ? `KOSPI ${kospiIndex.priceFormatted}` : 'KRX 실시간 연동'}
                    {kosdaqIndex ? ` · KOSDAQ ${kosdaqIndex.priceFormatted}` : ''}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
                  {kospiFeatured.map((stock) => {
                    const active = activeStock?.code === stock.code;
                    return (
                      <button
                        key={stock.code}
                        type="button"
                        onClick={() => setSelectedCode(stock.code)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#063729] text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {stock.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeStock ? (
                <div className="py-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-bold text-slate-900">{activeStock.name}</span>
                      <span className="text-xs font-mono text-slate-500">{activeStock.code}</span>
                    </div>
                    <div className="mt-1 flex items-baseline gap-2.5 tabular-nums">
                      <span className="text-2xl sm:text-3xl font-bold font-mono text-slate-900">
                        {activeStock.priceFormatted}원
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-sm font-mono font-semibold ${
                          activeStock.direction === 'up'
                            ? 'text-[#10B981]'
                            : activeStock.direction === 'down'
                              ? 'text-rose-600'
                              : 'text-slate-500'
                        }`}
                      >
                        {activeStock.direction === 'up' && (
                          <TrendingUp className="w-4 h-4" aria-hidden="true" />
                        )}
                        {activeStock.direction === 'down' && (
                          <TrendingDown className="w-4 h-4" aria-hidden="true" />
                        )}
                        {activeStock.change > 0 ? '+' : ''}
                        {activeStock.changeFormatted} ({activeStock.changeRate > 0 ? '+' : ''}
                        {activeStock.changeRate.toFixed(2)}%)
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-xs tabular-nums">
                    <div>
                      <span className="block text-slate-400">고가</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {activeStock.highFormatted}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">저가</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {activeStock.lowFormatted}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">거래대금</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {activeStock.tradingValue}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-sm text-slate-500">
                  한국 증시 실시간 시세를 불러오고 있습니다...
                </div>
              )}

              <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-5">
                <div className="md:col-span-6 rounded-xl border border-slate-200 overflow-hidden bg-[#F8FAF9]">
                  <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                    <span>매도·매수 호가 (클릭 시 가격 입력)</span>
                    <span>잔량</span>
                  </div>
                  <div className="divide-y divide-slate-100 text-xs font-mono tabular-nums">
                    {orderBook.asks.map((ask) => (
                      <button
                        key={`ask-${ask.price}`}
                        type="button"
                        onClick={() => setOrderPrice(ask.price)}
                        className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-rose-50/70 transition-colors cursor-pointer text-left"
                      >
                        <span className="font-semibold text-sky-700">
                          {ask.price.toLocaleString('ko-KR')}
                        </span>
                        <span className="text-slate-500">{ask.volume.toLocaleString('ko-KR')}</span>
                      </button>
                    ))}
                    {orderBook.bids.map((bid, idx) => (
                      <button
                        key={`bid-${bid.price}`}
                        type="button"
                        onClick={() => setOrderPrice(bid.price)}
                        className={`w-full px-3 py-1.5 flex items-center justify-between hover:bg-emerald-50/80 transition-colors cursor-pointer text-left ${
                          idx === 0 ? 'bg-emerald-50/60' : ''
                        }`}
                      >
                        <span className="font-semibold text-rose-600">
                          {bid.price.toLocaleString('ko-KR')}
                        </span>
                        <span className="text-slate-500">{bid.volume.toLocaleString('ko-KR')}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-6 flex flex-col justify-between gap-4">
                  <div className="space-y-3.5">
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setSide('buy')}
                        className={`py-2 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                          side === 'buy'
                            ? 'bg-[#10B981] text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        매수 (BUY)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSide('sell')}
                        className={`py-2 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                          side === 'sell'
                            ? 'bg-rose-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        매도 (SELL)
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        주문 단가 (KRW)
                      </label>
                      <input
                        type="number"
                        value={orderPrice || ''}
                        onChange={(e) => setOrderPrice(Math.max(0, Number(e.target.value)))}
                        className="w-full px-3 py-2 text-sm font-mono font-semibold tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-slate-600">주문 수량 (주)</label>
                        <div className="flex items-center gap-1">
                          {[1, 10, 50, 100].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setQty(preset)}
                              className={`px-2 py-0.5 text-[11px] font-mono rounded border cursor-pointer ${
                                qty === preset
                                  ? 'bg-[#063729] text-white border-[#063729]'
                                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {preset}주
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="number"
                        min={1}
                        value={qty}
                        onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                        className="w-full px-3 py-2 text-sm font-mono font-semibold tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <span className="text-slate-500">예상 주문 총액</span>
                      <span className="text-sm font-bold font-mono tabular-nums text-[#063729]">
                        {(orderPrice * qty).toLocaleString('ko-KR')}원
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSubmitOrder}
                    disabled={!activeStock || orderPrice <= 0}
                    className={`w-full py-3 text-sm font-bold text-white rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                      side === 'buy'
                        ? 'bg-[#10B981] hover:bg-[#059669]'
                        : 'bg-rose-600 hover:bg-rose-700'
                    }`}
                  >
                    {side === 'buy' ? '모의 매수 주문 체결' : '모의 매도 주문 체결'}
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-500 mb-2">최근 모의 체결 내역</div>
              {fills.length === 0 ? (
                <p className="text-xs text-slate-400">
                  호가창 가격을 선택하고 매수 또는 매도 주문 버튼을 눌러 실시간 체결을 체험해 보세요.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {fills.map((fill) => (
                    <div
                      key={fill.id}
                      className="flex items-center justify-between text-xs font-mono tabular-nums bg-slate-50 px-3 py-1.5 rounded-md border border-slate-200/70"
                    >
                      <span className="text-slate-500">{fill.time}</span>
                      <span className="font-sans font-semibold text-slate-800">{fill.stockName}</span>
                      <span
                        className={`font-sans font-bold ${
                          fill.side === 'buy' ? 'text-[#10B981]' : 'text-rose-600'
                        }`}
                      >
                        {fill.side === 'buy' ? '매수' : '매도'} {fill.qty}주
                      </span>
                      <span className="font-semibold text-slate-900">
                        {fill.total.toLocaleString('ko-KR')}원
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3-Column Core Competitiveness Banner */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-xl bg-white border border-slate-200 p-6 flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-[#063729] text-[#10B981] flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <EditableText
                id="pillar_1_title"
                as="h3"
                defaultText="0.008초 초고속 주문 체결"
                className="text-base font-bold text-[#063729]"
              />
              <EditableText
                id="pillar_1_desc"
                as="p"
                defaultText="글로벌 거래소 직결 전용 회선과 저지연 매칭 엔진으로 변동성 급등 구간에서도 슬리피지 없는 즉각 체결을 구현합니다."
                className="mt-1.5 text-sm text-slate-600 leading-relaxed"
              />
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-6 flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-[#063729] text-[#10B981] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <EditableText
                id="pillar_2_title"
                as="h3"
                defaultText="24시간 중단 없는 마켓"
                className="text-base font-bold text-[#063729]"
              />
              <EditableText
                id="pillar_2_desc"
                as="p"
                defaultText="아시아·유럽·미국 시장 개장 시간과 야간 선물 장세까지 24시간 실시간 호가와 전문 데스크 지원을 끊김 없이 제공합니다."
                className="mt-1.5 text-sm text-slate-600 leading-relaxed"
              />
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-6 flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-[#063729] text-[#10B981] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <EditableText
                id="pillar_3_title"
                as="h3"
                defaultText="금융권 수준 다중 보안"
                className="text-base font-bold text-[#063729]"
              />
              <EditableText
                id="pillar_3_desc"
                as="p"
                defaultText="256-bit 구간 암호화, 다중 방화벽 및 본사 승인 기반 출금·가입 검증 프로세스로 고객 자산을 빈틈없이 보호합니다."
                className="mt-1.5 text-sm text-slate-600 leading-relaxed"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
