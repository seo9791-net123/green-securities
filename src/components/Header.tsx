import React from 'react';
import { Users } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useCms } from './CmsContext';

interface HeaderProps {
  onOpenVisitorLogs: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenVisitorLogs }) => {
  const { isAdmin, dailyVisitors } = useCms();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark & Emblem */}
        <BrandLogo variant="dark" />

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-slate-600">
          <a
            href="#markets"
            className="hover:text-[#063729] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#10B981]"
          >
            실시간 시세
          </a>
          <a
            href="#trading-system"
            className="hover:text-[#063729] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#10B981]"
          >
            거래 시스템
          </a>
          <a
            href="#products"
            className="hover:text-[#063729] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#10B981]"
          >
            대표 상품
          </a>
          <a
            href="#events"
            className="hover:text-[#063729] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#10B981]"
          >
            이벤트·공지
          </a>
        </nav>

        {/* Zone 3: Daily Visitor Counter (visible only when logged in as admin) */}
        <div className="flex items-center shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenVisitorLogs}
              title="클릭하여 실시간 방문자 엑셀 로그 열기"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#063729] bg-emerald-50 hover:bg-emerald-100 border border-[#10B981]/40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              <Users className="w-3.5 h-3.5 text-[#10B981]" aria-hidden="true" />
              <span>일일방문자</span>
              <span className="font-mono font-bold text-[#063729]">
                {dailyVisitors.toLocaleString('ko-KR')}
              </span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
