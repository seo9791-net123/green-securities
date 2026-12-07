import React, { useEffect, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import type { KrxQuote, NasdaqStockQuote } from '../types/market';

interface TopLiveBannerProps {
  nasdaqStocks: NasdaqStockQuote[];
  kosdaqStocks: KrxQuote[];
}

export const TopLiveBanner: React.FC<TopLiveBannerProps> = ({ nasdaqStocks, kosdaqStocks }) => {
  const [usIndex, setUsIndex] = useState(0);
  const [krIndex, setKrIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setUsIndex((prev) => (nasdaqStocks.length > 0 ? (prev + 1) % nasdaqStocks.length : 0));
      setKrIndex((prev) => (kosdaqStocks.length > 0 ? (prev + 1) % kosdaqStocks.length : 0));
    }, 3000);
    return () => window.clearInterval(timer);
  }, [nasdaqStocks.length, kosdaqStocks.length]);

  const activeUs = nasdaqStocks[usIndex % Math.max(1, nasdaqStocks.length)];
  const activeKr = kosdaqStocks[krIndex % Math.max(1, kosdaqStocks.length)];

  return (
    <div className="bg-[#063729] text-white border-b border-white/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-10 flex items-center justify-between gap-4 text-xs">
        {/* Left: US Market LIVE (NASDAQ Top 10 rolling every 3s) */}
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 font-semibold tracking-tight text-[#34D399] whitespace-nowrap shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
            미국증시 LIVE
          </span>
          {activeUs ? (
            <div
              key={`us-${activeUs.symbol}-${usIndex}`}
              className="animate-ticker-enter flex items-center gap-2 tabular-nums truncate"
            >
              <span className="font-semibold text-white whitespace-nowrap">{activeUs.symbol}</span>
              <span className="hidden sm:inline text-white/70 whitespace-nowrap">{activeUs.nameKr}</span>
              <span className="font-mono font-medium text-white whitespace-nowrap">
                ${activeUs.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 font-mono font-medium whitespace-nowrap ${
                  activeUs.direction === 'up'
                    ? 'text-[#34D399]'
                    : activeUs.direction === 'down'
                      ? 'text-[#F87171]'
                      : 'text-white/70'
                }`}
              >
                {activeUs.direction === 'up' && <TrendingUp className="w-3 h-3" aria-hidden="true" />}
                {activeUs.direction === 'down' && <TrendingDown className="w-3 h-3" aria-hidden="true" />}
                {activeUs.changeRate > 0 ? '+' : ''}
                {activeUs.changeRate.toFixed(2)}%
              </span>
            </div>
          ) : (
            <span className="text-white/60">나스닥 상위 종목 시세 수신 중...</span>
          )}
        </div>

        {/* Right: KOSDAQ LIVE (10 KOSDAQ stocks from /api/krx rolling every 3s) */}
        <div className="flex items-center justify-end gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 font-semibold tracking-tight text-[#34D399] whitespace-nowrap shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
            코스닥 LIVE
          </span>
          {activeKr ? (
            <div
              key={`kr-${activeKr.code}-${krIndex}`}
              className="animate-ticker-enter flex items-center gap-2 tabular-nums truncate"
            >
              <span className="font-semibold text-white whitespace-nowrap">{activeKr.name}</span>
              <span className="hidden sm:inline font-mono text-white/60 whitespace-nowrap">{activeKr.code}</span>
              <span className="font-mono font-medium text-white whitespace-nowrap">
                {activeKr.priceFormatted}원
              </span>
              <span
                className={`inline-flex items-center gap-0.5 font-mono font-medium whitespace-nowrap ${
                  activeKr.direction === 'up'
                    ? 'text-[#34D399]'
                    : activeKr.direction === 'down'
                      ? 'text-[#F87171]'
                      : 'text-white/70'
                }`}
              >
                {activeKr.direction === 'up' && <TrendingUp className="w-3 h-3" aria-hidden="true" />}
                {activeKr.direction === 'down' && <TrendingDown className="w-3 h-3" aria-hidden="true" />}
                {activeKr.changeRate > 0 ? '+' : ''}
                {activeKr.changeRate.toFixed(2)}%
              </span>
            </div>
          ) : (
            <span className="text-white/60">코스닥 시세 수신 중...</span>
          )}
        </div>
      </div>
    </div>
  );
};
