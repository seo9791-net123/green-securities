import type { EventItem, GlobalProductItem, NoticeItem } from '../types/market';

export const GLOBAL_PRODUCTS: GlobalProductItem[] = [
  {
    code: 'NQ',
    name: '나스닥 100 선물',
    exchange: 'CME Globex',
    category: '해외 지수 선물',
    tickSize: '0.25 pt',
    tickValue: '$5.00 (마이크로 $0.50)',
    tradingHours: '평일 07:00 ~ 익일 06:00 (KST)',
    marginBasis: '미니 / 마이크로 선택 운용',
    summary:
      '엔비디아·애플·마이크로소프트 등 글로벌 빅테크 100대 기술주를 추종하는 대표 유동성 지수 선물입니다.',
  },
  {
    code: 'ES',
    name: 'S&P 500 지수 선물',
    exchange: 'CME Globex',
    category: '해외 지수 선물',
    tickSize: '0.25 pt',
    tickValue: '$12.50 (마이크로 $1.25)',
    tradingHours: '평일 07:00 ~ 익일 06:00 (KST)',
    marginBasis: '표준 위탁증거금 적용',
    summary:
      '미국 증시 시가총액 상위 500개 우량 기업의 흐름을 가장 넓은 호가 깊이로 거래할 수 있습니다.',
  },
  {
    code: 'CL',
    name: 'WTI 크루드 오일',
    exchange: 'NYMEX',
    category: '원자재 에너지',
    tickSize: '$0.01 / 배럴',
    tickValue: '$10.00 (마이크로 $1.00)',
    tradingHours: '평일 07:00 ~ 익일 06:00 (KST)',
    marginBasis: '실시간 변동성 연동 관리',
    summary:
      '글로벌 원유 가격 벤치마크인 서부텍사스산원유 선물로 지정학·거시지표 발표 시 즉각 대응이 가능합니다.',
  },
  {
    code: 'GC',
    name: '국제 금 (GOLD) 선물',
    exchange: 'COMEX',
    category: '귀금속 안전자산',
    tickSize: '$0.10 / 온스',
    tickValue: '$10.00 (마이크로 $1.00)',
    tradingHours: '평일 07:00 ~ 익일 06:00 (KST)',
    marginBasis: '헷지 및 분산 투자 우대',
    summary:
      '금리·달러 인덱스 변화에 민감하게 반응하는 대표 안전자산 상품으로 24시간 연속 호가를 지원합니다.',
  },
];

export const PLATFORM_EVENTS: EventItem[] = [
  {
    id: 'engine-v3-upgrade',
    category: '시스템 안내',
    period: '상시 운영',
    title: '차세대 초고속 주문 엔진 V3.0 정식 오픈',
    summary:
      '글로벌 주요 거래소 직결 전용 회선을 통해 0.008초 대의 안정적인 주문 체결과 끊김 없는 실시간 호가 환경을 제공합니다.',
    image: '/src/assets/images/event_commission_discount_1796653230990.jpg',
    fullDescription: [
      '그린 증권(GREEN SECURITIES)의 차세대 초고속 주문 체결 엔진 V3.0이 정식 가동되어 국내외 주요 파생상품 및 주식 거래 환경이 대폭 고도화되었습니다.',
      '시카고(CME)·뉴욕(NYMEX·COMEX)·여의도(KRX) 거점 간 전용 광회선 라우팅을 최적화하여 지표 발표 직후 거래량이 집중되는 구간에서도 0.008초 대의 일관된 체결 응답 속도를 유지합니다.',
      '전용 HTS 내 원클릭 호가 주문, 다중 분할 체결, MIT 예약 손익절 모듈이 기본 탑재되어 별도 설정 없이 즉시 고성능 트레이딩 인프라를 이용하실 수 있습니다.',
    ],
    tiers: [
      { grade: '주문 체결 속도', condition: '전용 광회선 직결 라우팅', benefit: '평균 0.008초 초저지연 체결', limit: '전 계좌 기본 적용' },
      { grade: '호가 갱신 주기', condition: 'CME · KRX 실시간 스트림', benefit: '지연 없는 틱 단위 호가 반영', limit: '24시간 연속 동기화' },
      { grade: '주문 보호 기능', condition: 'HTS 원클릭 주문 활성화', benefit: 'MIT 예약 및 자동 손익절 지원', limit: 'HTS V3.0 기본 탑재' },
      { grade: '전담 데스크', condition: '장애·네트워크 긴급 대응', benefit: '24시간 전문 데스크 핫라인 운영', limit: '연중무휴 지원' },
    ],
    caution: '최적의 체결 성능을 유지하기 위해 가급적 유선 네트워크 환경에서 최신 버전의 그린 증권 전용 HTS를 실행해 주시기 바랍니다.',
  },
  {
    id: 'global-realtime-market-data',
    category: '데이터 서비스',
    period: '정회원 대상',
    title: 'CME·NYMEX·COMEX 글로벌 실시간 시세 제공',
    summary:
      '나스닥 100, S&P 500, 크루드오일, 골드 등 주요 해외선물 종목의 지연 없는 실시간 틱 차트와 호가 데이터를 지원합니다.',
    image: '/src/assets/images/event_welcome_bonus_1796653229882.jpg',
    fullDescription: [
      '해외선물 및 글로벌 지수 투자에서 가장 중요한 요소는 지연 없는 정확한 시장 데이터입니다. 그린 증권은 정회원 승인 완료 고객에게 공식 글로벌 거래소의 실시간 틱 시세를 제공합니다.',
      '나스닥 100(NQ), S&P 500(ES), WTI 크루드오일(CL), 국제 금(GC)을 비롯한 주요 품목의 다단 호가 잔량과 분봉·틱봉·일봉 멀티 차트를 동시에 조회할 수 있습니다.',
      '한국 증시(KOSPI·KOSDAQ) 핵심 종목 시세 역시 단일 HTS 화면에서 함께 모니터링할 수 있어 글로벌 자산 간 상관관계 분석에 최적화되어 있습니다.',
    ],
    tiers: [
      { grade: '지수 선물 시세', condition: 'CME 나스닥 100 · S&P 500', benefit: '실시간 틱 차트 및 10단 호가 제공', limit: '정회원 즉시 지원' },
      { grade: '에너지·원자재', condition: 'NYMEX WTI 크루드오일', benefit: '배럴 단위 실시간 체결가 · 거래량', limit: '야간장 포함 23시간' },
      { grade: '귀금속 안전자산', condition: 'COMEX 국제 금 (Gold)', benefit: '온스 단위 정밀 호가 스트림', limit: '다중 차트 연동' },
      { grade: '국내 증시 연동', condition: 'KRX 코스피 · 코스닥', benefit: '대표 종목 실시간 호가 · 체결강도', limit: 'HTS 통합 화면 제공' },
    ],
    caution: '실시간 시세 데이터는 본사 정회원 승인 완료 후 전용 HTS 로그인 시 자동으로 활성화되며, 상업적 재배포는 제한됩니다.',
  },
  {
    id: 'daily-macro-briefing-report',
    category: '리서치',
    period: '매일 업데이트',
    title: '글로벌 거시경제 및 주요 지표 데일리 브리핑',
    summary:
      '미국 증시 개장 전 핵심 경제 지표 일정과 주요 섹터별 시장 동향을 정리한 전담 리서치 리포트를 무료로 열람하실 수 있습니다.',
    image: '/src/assets/images/event_trading_contest_1796653230174.jpg',
    fullDescription: [
      '그린 증권 리서치 센터는 글로벌 시장의 핵심 변수를 빠르게 파악할 수 있도록 매일 장 전·장 후 데일리 거시경제 브리핑 리포트를 발행합니다.',
      '미국 CPI(소비자물가지수), 비농업 고용지표, FOMC 금리 결정 등 주요 경제 캘린더와 함께 나스닥 빅테크·에너지·귀금속 섹터별 핵심 수급 포인트를 한눈에 정리해 드립니다.',
      '정기 교육 세미나 자료 및 HTS 차트 활용 가이드도 함께 제공되어 체계적인 시장 분석과 리스크 관리 기준 수립에 도움을 드립니다.',
    ],
    tiers: [
      { grade: '프리마켓 브리핑', condition: '매일 21:00 (KST) 발행', benefit: '미국 개장 전 핵심 이슈 및 지표 요약', limit: '전체 회원 무료 열람' },
      { grade: '아시아장 리뷰', condition: '매일 16:00 (KST) 발행', benefit: '코스피·코스닥 수급 및 업종 동향 분석', limit: '데일리 리포트 아카이브' },
      { grade: '거시 지표 캘린더', condition: '주간 단위 사전 업데이트', benefit: 'FOMC · 고용 · 물가 발표 일정 알림', limit: 'HTS 공지 연동' },
      { grade: '시스템 교육 자료', condition: 'HTS 활용 및 리스크 관리', benefit: '차트 지표 설정 · 주문 기능 안내서', limit: '상시 열람 가능' },
    ],
    caution: '리서치 리포트는 고객의 시장 이해를 돕기 위한 정보 제공 자료이며, 최종 투자 판단과 책임은 투자자 본인에게 있습니다.',
  },
];

export const PLATFORM_NOTICES: NoticeItem[] = [
  {
    id: 'notice-1',
    category: '시스템 안내',
    date: '2026.12.07',
    title: '그린 증권 HTS 차세대 초고속 주문 엔진 V3.0 (0.008s) 정규 업데이트 완료 안내',
    content:
      '글로벌 전용선 라우팅 최적화 및 호가창 렌더링 지연 개선 패치가 반영되었습니다. 신규 설치 고객은 가입코드 인증 후 최신 버전의 HTS 패키지를 즉시 내려받으실 수 있습니다.',
  },
  {
    id: 'notice-2',
    category: '시장 운영',
    date: '2026.12.04',
    title: '미국 CME·NYMEX 연말 주요 경제지표 발표 주간 증거금 관리 안내',
    content:
      '미국 고용지표 및 FOMC 일정 기간 중 나스닥 100(NQ), S&P 500(ES), WTI 오일(CL) 선물의 단기 변동성이 확대될 수 있으니 계좌 유지증거금 비율을 사전에 점검하시기 바랍니다.',
  },
  {
    id: 'notice-3',
    category: '보안·승인',
    date: '2026.11.29',
    title: '신규 회원가입 본사 안전 승인 절차(5~30분 소요) 운영 시간 안내',
    content:
      '고객 자산 보호 및 명의도용 방지를 위해 HTS 설치 후 회원가입 시 24시간 전담 보안팀의 본사 승인 절차가 진행됩니다. 접수 후 평균 5분~30분 이내 승인 완료 알림을 발송해 드립니다.',
  },
  {
    id: 'notice-4',
    category: '시세 연동',
    date: '2026.11.22',
    title: 'KRX 코스피 대표주·코스닥 시가총액 상위 10개 종목 실시간 호가 서비스 확장',
    content:
      '삼성전자, SK하이닉스, 현대차 및 코스닥 바이오·2차전지·로봇 핵심 10개 종목의 실시간 시세 및 체결 데이터를 지연 없이 제공합니다.',
  },
];
