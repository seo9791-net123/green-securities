import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import type { KrxQuote, MajorIndexQuote } from '../types/market';

interface MajorIndicesBarProps {
  majorIndices: MajorIndexQuote[];
  kospiIndex: KrxQuote | null;
  kosdaqIndex: KrxQuote | null;
}

export const MajorIndicesBar: React.FC<MajorIndicesBarProps> = ({
  majorIndices,
  kospiIndex,
  kosdaqIndex,
}) => {
  return (
    <section id="markets" className="bg-white border-b border-slate-200 py-6">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5 text-xs text-slate-500">
            <span className="font-bold text-[#063729] text-sm">실시간 글로벌 4대 핵심 지수</span>
            <span aria-hidden="true">·</span>
            <span>실시간 ETF 기준 환산 지수 및 국제 원자재 시세</span>
          </div>
          {(kospiIndex || kosdaqIndex) && (
            <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-600">
              {kospiIndex && (
                <span>
                  <strong className="text-slate-900 mr-1.5">KOSPI</strong>
                  {kospiIndex.priceFormatted}
                  <span
                    className={`ml-1.5 font-semibold ${
                      kospiIndex.direction === 'up'
                        ? 'text-emerald-600'
                        : kospiIndex.direction === 'down'
                          ? 'text-rose-600'
                          : 'text-slate-500'
                    }`}
                  >
                    {kospiIndex.changeRate > 0 ? '+' : ''}
                    {kospiIndex.changeRate.toFixed(2)}%
                  </span>
                </span>
              )}
              {kosdaqIndex && (
                <span>
                  <strong className="text-slate-900 mr-1.5">KOSDAQ</strong>
                  {kosdaqIndex.priceFormatted}
                  <span
                    className={`ml-1.5 font-semibold ${
                      kosdaqIndex.direction === 'up'
                        ? 'text-emerald-600'
                        : kosdaqIndex.direction === 'down'
                          ? 'text-rose-600'
                          : 'text-slate-500'
                    }`}
                  >
                    {kosdaqIndex.changeRate > 0 ? '+' : ''}
                    {kosdaqIndex.changeRate.toFixed(2)}%
                  </span>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {majorIndices.map((idx) => {
            const isUp = idx.direction === 'up';
            const isDown = idx.direction === 'down';
            return (
              <div
                key={idx.id}
                className="rounded-xl border border-slate-200 bg-[#F8FAF9] px-5 py-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 whitespace-nowrap">
                    {idx.name}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 font-mono whitespace-nowrap">
                    {idx.subtitle}
                  </div>
                </div>
                <div className="text-right tabular-nums shrink-0">
                  <div className="text-lg font-bold font-mono text-[#063729]">
                    {idx.unit === '$' ? '$' : ''}
                    {idx.price.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                  <div
                    className={`mt-0.5 inline-flex items-center justify-end gap-1 text-xs font-mono font-semibold ${
                      isUp ? 'text-[#10B981]' : isDown ? 'text-rose-600' : 'text-slate-500'
                    }`}
                  >
                    {isUp && <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />}
                    {isDown && <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>
                      {idx.change > 0 ? '+' : ''}
                      {idx.change.toFixed(2)} ({idx.changeRate > 0 ? '+' : ''}
                      {idx.changeRate.toFixed(2)}%)
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
