import React from 'react';
import { CheckCircle2, Clock, Download, Monitor, Shield, Zap } from 'lucide-react';
import type { KrxQuote } from '../types/market';
import { EditableImage } from './EditableImage';
import { EditableText } from './EditableText';
import { KrxHtsLiveCard } from './KrxHtsLiveCard';

interface TradingSystemSectionProps {
  kospiFeatured: KrxQuote[];
  kospiIndex: KrxQuote | null;
  kosdaqIndex: KrxQuote | null;
  kpi200Index: KrxQuote | null;
  semiconductorIndex: KrxQuote | null;
  kospi200Futures: KrxQuote | null;
  onOpenDownload: () => void;
}

export const TradingSystemSection: React.FC<TradingSystemSectionProps> = ({
  kospiFeatured,
  kospiIndex,
  kosdaqIndex,
  kpi200Index,
  semiconductorIndex,
  kospi200Futures,
  onOpenDownload,
}) => {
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
            defaultText="실시간 캔들 차트와 이동평균선, KRX 호가 잔량이 결합된 그린 증권 전용 HTS 인터페이스를 지금 바로 확인해 보세요."
            className="text-sm text-slate-600 max-w-md"
          />
        </div>

        {/* Main 2-Column Trading System Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Card: Dedicated HTS Intro Card (#063729) */}
          <div className="lg:col-span-4 -mx-4 sm:mx-0 rounded-none sm:rounded-2xl bg-[#063729] text-white px-4 pt-6 pb-0 sm:p-6 flex flex-col justify-between gap-5 border-y sm:border border-[#0A4A38] overflow-hidden">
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
            <div className="-mx-4 w-[calc(100%+2rem)] sm:mx-0 sm:w-full aspect-video rounded-none sm:rounded-xl overflow-hidden border-t sm:border border-white/15 bg-[#04281E]">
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

          {/* Right Card: High-Density HTS Style KRX LIVE Card */}
          <KrxHtsLiveCard
            kospiFeatured={kospiFeatured}
            kospiIndex={kospiIndex}
            kosdaqIndex={kosdaqIndex}
            kpi200Index={kpi200Index}
            semiconductorIndex={semiconductorIndex}
            kospi200Futures={kospi200Futures}
          />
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
