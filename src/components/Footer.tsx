import React from 'react';
import { BrandLogo } from './BrandLogo';
import { useCms } from './CmsContext';
import { EditableText } from './EditableText';

interface FooterProps {
  onOpenDownload: () => void;
  onOpenGuide: () => void;
  onOpenLogin: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenDownload,
  onOpenGuide,
  onOpenLogin,
}) => {
  const { isAdmin, logoutAdmin } = useCms();

  return (
    <footer className="bg-[#04281E] text-white/75 border-t border-white/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-8 pb-8 border-b border-white/10">
          <div className="space-y-3 max-w-md">
            <BrandLogo variant="light" />
            <EditableText
              id="footer_intro"
              as="p"
              defaultText="그린 증권(GREEN SECURITIES)은 차세대 글로벌 파생상품 및 국내외 실시간 시세 연동을 지원하는 전문 핀테크 금융 투자 플랫폼입니다."
              className="text-xs leading-relaxed text-white/65"
            />
            <div className="text-xs text-white/65 space-y-1">
              <EditableText
                id="footer_company_name"
                as="p"
                defaultText="상호: 주식회사 그린 증권 (GREEN SECURITIES Co., Ltd.)"
              />
              <EditableText
                id="footer_support"
                as="p"
                defaultText="고객지원센터: 1588-7900 · 해외선물 야간 데스크 24시간 운영"
              />
              <EditableText
                id="footer_address"
                as="p"
                defaultText="본사: 서울특별시 영등포구 여의대로 금융타워 24층"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-10 text-xs">
            <div className="space-y-2.5">
              <div className="font-bold text-white">플랫폼 안내</div>
              <ul className="space-y-2">
                <li>
                  <a href="#markets" className="hover:text-[#34D399] transition-colors">
                    실시간 시세
                  </a>
                </li>
                <li>
                  <a href="#trading-system" className="hover:text-[#34D399] transition-colors">
                    KRX 모의 주문
                  </a>
                </li>
                <li>
                  <a href="#products" className="hover:text-[#34D399] transition-colors">
                    글로벌 대표 상품
                  </a>
                </li>
                <li>
                  <a href="#events" className="hover:text-[#34D399] transition-colors">
                    이벤트 · 공지사항
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="font-bold text-white">고객 지원</div>
              <ul className="space-y-2">
                <li>
                  <button
                    type="button"
                    onClick={onOpenDownload}
                    className="hover:text-[#34D399] transition-colors cursor-pointer"
                  >
                    HTS 프로그램 다운로드
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenGuide}
                    className="hover:text-[#34D399] transition-colors cursor-pointer"
                  >
                    5단계 설치 가이드
                  </button>
                </li>
                <li>
                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={logoutAdmin}
                      className="text-[#34D399] hover:underline transition-colors cursor-pointer font-semibold"
                    >
                      로그아웃
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenLogin}
                      className="hover:text-[#34D399] transition-colors cursor-pointer"
                    >
                      관리자 로그인
                    </button>
                  )}
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[11px] text-white/50">
          <EditableText
            id="footer_disclaimer"
            as="p"
            defaultText="투자 유의사항: 금융투자상품은 자산가격 변동, 환율 변동 등에 따라 투자원금의 손실이 발생할 수 있으며, 그 손실은 투자자에게 귀속됩니다. 거래 전 상품설명서 및 약관을 반드시 확인하시기 바랍니다."
            className="leading-relaxed max-w-3xl"
          />
          <p className="whitespace-nowrap shrink-0 font-mono">
            © 2016 GREEN SECURITIES (그린 증권). All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};
