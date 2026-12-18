import { useCallback, useEffect, useState } from 'react';
import { AdminInquiriesModal } from './components/AdminInquiriesModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminSettingsModal } from './components/AdminSettingsModal';
import { AdminToolbar } from './components/AdminToolbar';
import { CmsProvider } from './components/CmsContext';
import { EventsAndNoticesSection } from './components/EventsAndNoticesSection';
import { FloatingRichTextToolbar } from './components/FloatingRichTextToolbar';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MajorIndicesBar } from './components/MajorIndicesBar';
import { Modals } from './components/Modals';
import { ProductsSection } from './components/ProductsSection';
import { TopLiveBanner } from './components/TopLiveBanner';
import { TradingSystemSection } from './components/TradingSystemSection';
import { VisitorLogsModal } from './components/VisitorLogsModal';
import type {
  EventItem,
  GlobalMarketResponse,
  KrxQuote,
  KrxResponse,
  MajorIndexQuote,
  NasdaqStockQuote,
} from './types/market';

const INITIAL_MAJOR_INDICES: MajorIndexQuote[] = [
  {
    id: 'nasdaq100',
    name: '나스닥 100',
    subtitle: 'QQQ × 40.2',
    etfSymbol: 'QQQ',
    etfPrice: 0,
    price: 0,
    change: 0,
    changeRate: 0,
    unit: 'pt',
    direction: 'flat',
    localTradedAt: '',
  },
  {
    id: 'sp500',
    name: 'S&P 500',
    subtitle: 'SPY × 10.02',
    etfSymbol: 'SPY',
    etfPrice: 0,
    price: 0,
    change: 0,
    changeRate: 0,
    unit: 'pt',
    direction: 'flat',
    localTradedAt: '',
  },
  {
    id: 'crudeoil',
    name: '크루드오일',
    subtitle: 'USO × 0.60 (WTI)',
    etfSymbol: 'USO',
    etfPrice: 0,
    price: 0,
    change: 0,
    changeRate: 0,
    unit: '$',
    direction: 'flat',
    localTradedAt: '',
  },
  {
    id: 'gold',
    name: '골드',
    subtitle: 'GLD × 10.85',
    etfSymbol: 'GLD',
    etfPrice: 0,
    price: 0,
    change: 0,
    changeRate: 0,
    unit: '$',
    direction: 'flat',
    localTradedAt: '',
  },
];

function GreenSecuritiesShell() {
  const [krxData, setKrxData] = useState<KrxResponse | null>(null);
  const [globalData, setGlobalData] = useState<GlobalMarketResponse | null>(null);

  // User & Admin modal states
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isVisitorLogsOpen, setIsVisitorLogsOpen] = useState(false);
  const [isInquiriesOpen, setIsInquiriesOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const fetchMarketFeeds = useCallback(async () => {
    try {
      const [krxRes, globalRes] = await Promise.all([fetch('/api/krx'), fetch('/api/global')]);
      if (krxRes.ok) {
        const krxJson: KrxResponse = await krxRes.json();
        if (krxJson.ok) setKrxData(krxJson);
      }
      if (globalRes.ok) {
        const globalJson: GlobalMarketResponse = await globalRes.json();
        if (globalJson.ok) setGlobalData(globalJson);
      }
    } catch (err) {
      console.error('Market feed fetch error:', err);
    }
  }, []);

  useEffect(() => {
    fetchMarketFeeds();
    const timer = window.setInterval(fetchMarketFeeds, 8000);
    return () => window.clearInterval(timer);
  }, [fetchMarketFeeds]);

  const nasdaqStocks: NasdaqStockQuote[] = globalData?.nasdaqStocks ?? [];
  const majorIndices: MajorIndexQuote[] = globalData?.majorIndices ?? INITIAL_MAJOR_INDICES;
  const kosdaqTop10: KrxQuote[] = krxData?.kosdaqTop10 ?? [];
  const kospiFeatured: KrxQuote[] = krxData?.kospiFeatured ?? [];
  const kospiIndex: KrxQuote | null = krxData?.indices?.KOSPI ?? null;
  const kosdaqIndex: KrxQuote | null = krxData?.indices?.KOSDAQ ?? null;
  const kpi200Index: KrxQuote | null = krxData?.indices?.KPI200 ?? null;
  const semiconductorIndex: KrxQuote | null = krxData?.indices?.SEMICONDUCTOR ?? null;
  const kospi200Futures: KrxQuote | null = krxData?.kospi200Futures ?? kpi200Index;

  const handleOpenDownload = () => {
    setIsGuideOpen(false);
    setSelectedEvent(null);
    setIsCompleteOpen(false);
    setIsDownloadOpen(true);
  };

  const handleSuccessCodeVerified = () => {
    setIsDownloadOpen(false);
    setIsCompleteOpen(true);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8FAF9] text-[#0F172A] overflow-x-clip">
      <AdminToolbar
        onOpenVisitorLogs={() => setIsVisitorLogsOpen(true)}
        onOpenInquiries={() => setIsInquiriesOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <TopLiveBanner nasdaqStocks={nasdaqStocks} kosdaqStocks={kosdaqTop10} />

      <Header onOpenVisitorLogs={() => setIsVisitorLogsOpen(true)} />

      <main className="flex-1">
        <HeroSection
          onOpenDownload={handleOpenDownload}
          onOpenGuide={() => setIsGuideOpen(true)}
        />

        <MajorIndicesBar
          majorIndices={majorIndices}
          kospiIndex={kospiIndex}
          kosdaqIndex={kosdaqIndex}
        />

        <TradingSystemSection
          kospiFeatured={kospiFeatured}
          kospiIndex={kospiIndex}
          kosdaqIndex={kosdaqIndex}
          kpi200Index={kpi200Index}
          semiconductorIndex={semiconductorIndex}
          kospi200Futures={kospi200Futures}
          onOpenDownload={handleOpenDownload}
        />

        <ProductsSection onOpenDownload={handleOpenDownload} />

        <EventsAndNoticesSection onSelectEvent={(evt) => setSelectedEvent(evt)} />
      </main>

      <Footer
        onOpenDownload={handleOpenDownload}
        onOpenGuide={() => setIsGuideOpen(true)}
        onOpenLogin={() => setIsLoginOpen(true)}
      />

      <FloatingRichTextToolbar />

      <Modals
        isDownloadOpen={isDownloadOpen}
        isCompleteOpen={isCompleteOpen}
        isGuideOpen={isGuideOpen}
        selectedEvent={selectedEvent}
        onCloseDownload={() => setIsDownloadOpen(false)}
        onSuccessCodeVerified={handleSuccessCodeVerified}
        onCloseComplete={() => setIsCompleteOpen(false)}
        onCloseGuide={() => setIsGuideOpen(false)}
        onCloseEvent={() => setSelectedEvent(null)}
        onSelectUpdatedEvent={(evt) => setSelectedEvent(evt)}
        onOpenDownloadFromOther={handleOpenDownload}
      />

      <AdminLoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
      <VisitorLogsModal isOpen={isVisitorLogsOpen} onClose={() => setIsVisitorLogsOpen(false)} />
      <AdminInquiriesModal isOpen={isInquiriesOpen} onClose={() => setIsInquiriesOpen(false)} />
      <AdminSettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <CmsProvider>
      <GreenSecuritiesShell />
    </CmsProvider>
  );
}
