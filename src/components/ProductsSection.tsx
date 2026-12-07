import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { GLOBAL_PRODUCTS } from '../data/platformContent';

interface ProductsSectionProps {
  onOpenDownload: () => void;
}

export const ProductsSection: React.FC<ProductsSectionProps> = ({ onOpenDownload }) => {
  return (
    <section id="products" className="py-14 lg:py-16 bg-white border-t border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-[#10B981] uppercase mb-2">
              GLOBAL PRODUCTS
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#063729] tracking-tight [text-wrap:balance]">
              글로벌 대표 파생상품 라인업
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-md">
            유동성이 가장 풍부한 CME·NYMEX·COMEX 핵심 4대 글로벌 선물 종목을 미니 및 마이크로 계약 단위로 유연하게 거래하세요.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {GLOBAL_PRODUCTS.map((product) => (
            <article
              key={product.code}
              className="rounded-xl border border-slate-200 bg-[#F8FAF9] p-6 flex flex-col justify-between gap-5 hover:border-[#10B981]/60 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                  <span className="font-mono font-bold text-[#063729]">{product.code}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{product.exchange}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{product.category}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{product.name}</h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  {product.summary}
                </p>
              </div>

              <div className="space-y-2 pt-4 border-t border-slate-200/80 text-xs tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">최소 호가</span>
                  <span className="font-mono font-semibold text-slate-800">{product.tickSize}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">틱 가치</span>
                  <span className="font-mono font-semibold text-slate-800">{product.tickValue}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">거래 시간</span>
                  <span className="font-mono font-medium text-slate-700">{product.tradingHours}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">운용 기준</span>
                  <span className="font-medium text-[#063729]">{product.marginBasis}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenDownload}
                className="w-full py-2.5 px-4 text-xs font-bold text-[#063729] bg-white hover:bg-[#063729] hover:text-white border border-slate-300 hover:border-[#063729] rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>HTS에서 시세·주문 실행</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
