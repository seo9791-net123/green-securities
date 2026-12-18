import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileArchive,
  ImagePlus,
  KeyRound,
  Loader2,
  MonitorCheck,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { uploadSiteAsset } from '../lib/firebase';
import type { EventItem, EventTierRow } from '../types/market';
import { useCms } from './CmsContext';
import { EditableImage } from './EditableImage';

interface ModalsProps {
  isDownloadOpen: boolean;
  isCompleteOpen: boolean;
  isGuideOpen: boolean;
  selectedEvent: EventItem | null;
  onCloseDownload: () => void;
  onSuccessCodeVerified: () => void;
  onCloseComplete: () => void;
  onCloseGuide: () => void;
  onCloseEvent: () => void;
  onSelectUpdatedEvent: (evt: EventItem) => void;
  onOpenDownloadFromOther: () => void;
}

const INSTALL_STEPS = [
  {
    step: '01',
    title: '가입코드 인증 및 다운로드',
    desc: 'HTS다운로드 버튼 클릭 후 안내받은 가입코드를 입력하여 설치 압축 파일(GreenSecurities_HTS_Setup.zip)을 내려받습니다.',
    icon: KeyRound,
  },
  {
    step: '02',
    title: '압축 해제 및 설치 파일 실행',
    desc: '브라우저 우측 상단 다운로드 목록 또는 다운로드 폴더에서 압축을 풀고 설치 프로그램을 실행합니다.',
    icon: FileArchive,
  },
  {
    step: '03',
    title: 'Windows 보안 안내 시 실행 허용',
    desc: 'PC 보호 창이 표시될 경우 [추가 정보]를 클릭한 뒤 하단 [실행] 버튼을 눌러 정상 설치를 이어갑니다.',
    icon: ShieldAlert,
  },
  {
    step: '04',
    title: '설치 완료 및 HTS 프로그램 실행',
    desc: '설치가 완료되면 바탕화면의 그린 증권(GREEN SECURITIES) HTS 아이콘을 실행하고 회원가입을 진행합니다.',
    icon: MonitorCheck,
  },
  {
    step: '05',
    title: '본사 승인 완료 후 즉시 거래 시작',
    desc: '안전 거래를 위한 본사 승인 절차(약 5분~30분 소요)가 완료되면 국내외 실시간 시세와 거래를 즉시 이용할 수 있습니다.',
    icon: UserCheck,
  },
];

export const Modals: React.FC<ModalsProps> = ({
  isDownloadOpen,
  isCompleteOpen,
  isGuideOpen,
  selectedEvent,
  onCloseDownload,
  onSuccessCodeVerified,
  onCloseComplete,
  onCloseGuide,
  onCloseEvent,
  onSelectUpdatedEvent,
  onOpenDownloadFromOther,
}) => {
  const { isAdmin, settings, updateEvents, saveAllChanges } = useCms();
  const [joinCode, setJoinCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [eventImgFailed, setEventImgFailed] = useState(false);

  // Admin Event Detail Editor local state
  const [draftEvent, setDraftEvent] = useState<EventItem | null>(null);
  const [uploadingDetailImg, setUploadingDetailImg] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const detailImgInputRef = useRef<HTMLInputElement | null>(null);
  const heroEventImgInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const anyModalOpen = isDownloadOpen || isCompleteOpen || isGuideOpen || selectedEvent !== null;

  useEffect(() => {
    if (anyModalOpen) {
      const previous = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = previous;
      };
    }
    return undefined;
  }, [anyModalOpen]);

  useEffect(() => {
    if (isDownloadOpen) {
      setJoinCode('');
      setCodeError('');
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [isDownloadOpen]);

  useEffect(() => {
    setEventImgFailed(false);
    if (selectedEvent) {
      setDraftEvent({
        ...selectedEvent,
        detailImages: selectedEvent.detailImages ? [...selectedEvent.detailImages] : [],
        fullDescription: [...selectedEvent.fullDescription],
        tiers: selectedEvent.tiers.map((t) => ({ ...t })),
      });
    } else {
      setDraftEvent(null);
    }
  }, [selectedEvent]);

  useEffect(() => {
    if (!anyModalOpen) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isCompleteOpen) onCloseComplete();
        else if (isDownloadOpen) onCloseDownload();
        else if (isGuideOpen) onCloseGuide();
        else if (selectedEvent) onCloseEvent();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    anyModalOpen,
    isCompleteOpen,
    isDownloadOpen,
    isGuideOpen,
    selectedEvent,
    onCloseComplete,
    onCloseDownload,
    onCloseGuide,
    onCloseEvent,
  ]);

  const triggerZipDownload = () => {
    const link = document.createElement('a');
    link.href = settings.htsDownloadPath || '/api/download-hts?code=dia7';
    link.download = 'GreenSecurities_HTS_Setup.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const expectedCode = (settings.joinCode || 'dia7').trim().toLowerCase();
    const normalized = joinCode.trim().toLowerCase();
    if (normalized !== expectedCode) {
      setCodeError('올바른 가입코드가 아닙니다. 담당자에게 안내받은 가입코드를 다시 확인해 주세요.');
      return;
    }
    setCodeError('');
    triggerZipDownload();
    onSuccessCodeVerified();
  };

  const handleUploadHeroEventImg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !draftEvent) return;
    setUploadingDetailImg(true);
    try {
      const url = await uploadSiteAsset('events', file);
      const updated: EventItem = { ...draftEvent, image: url };
      setDraftEvent(updated);
      setEventImgFailed(false);
    } catch (err) {
      console.error('Event hero image upload failed:', err);
    } finally {
      setUploadingDetailImg(false);
      e.target.value = '';
    }
  };

  const handleAddDetailImg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !draftEvent) return;
    setUploadingDetailImg(true);
    try {
      const url = await uploadSiteAsset('events', file);
      setDraftEvent({
        ...draftEvent,
        detailImages: [...(draftEvent.detailImages || []), url],
      });
    } catch (err) {
      console.error('Event detail image upload failed:', err);
    } finally {
      setUploadingDetailImg(false);
      e.target.value = '';
    }
  };

  const handleRemoveDetailImg = (idx: number) => {
    if (!draftEvent) return;
    const nextImgs = (draftEvent.detailImages || []).filter((_, i) => i !== idx);
    setDraftEvent({ ...draftEvent, detailImages: nextImgs });
  };

  const handleUpdateTier = (idx: number, field: keyof EventTierRow, val: string) => {
    if (!draftEvent) return;
    const nextTiers = draftEvent.tiers.map((row, i) => (i === idx ? { ...row, [field]: val } : row));
    setDraftEvent({ ...draftEvent, tiers: nextTiers });
  };

  const handleAddTier = () => {
    if (!draftEvent) return;
    setDraftEvent({
      ...draftEvent,
      tiers: [
        ...draftEvent.tiers,
        { grade: '신규 구간', condition: '조건 입력', benefit: '혜택 내용 입력', limit: '기준 입력' },
      ],
    });
  };

  const handleRemoveTier = (idx: number) => {
    if (!draftEvent) return;
    setDraftEvent({
      ...draftEvent,
      tiers: draftEvent.tiers.filter((_, i) => i !== idx),
    });
  };

  const handleApplyEventDraft = async (persistToFirestore: boolean) => {
    if (!draftEvent) return;
    const nextEvents = settings.events.map((evt) => (evt.id === draftEvent.id ? draftEvent : evt));
    updateEvents(nextEvents);
    onSelectUpdatedEvent(draftEvent);
    if (persistToFirestore) {
      setSavingEvent(true);
      await saveAllChanges();
      setSavingEvent(false);
    }
  };

  if (!anyModalOpen) return null;

  const activeEvent = draftEvent || selectedEvent;

  return (
    <>
      {/* 1. Join Code Auth Download Modal */}
      {isDownloadOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="download-modal-title"
          onClick={onCloseDownload}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#063729] px-6 py-5 flex items-center justify-between text-white">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-[#34D399] uppercase">
                  GREEN SECURITIES HTS
                </p>
                <h2 id="download-modal-title" className="text-lg font-bold mt-0.5">
                  그린 증권 전용 HTS 다운로드
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseDownload}
                aria-label="다운로드 창 닫기"
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleVerifySubmit} className="p-6 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                안전한 전용 거래 프로그램 제공을 위해 승인된 회원 가입코드 인증 후 설치 파일(<span className="font-mono text-xs text-slate-800">.zip</span>)을 내려받으실 수 있습니다.
              </p>

              <div>
                <label
                  htmlFor="join-code-input"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  가입코드 입력
                </label>
                <input
                  ref={inputRef}
                  id="join-code-input"
                  type="text"
                  value={joinCode}
                  onChange={(e) => {
                    setJoinCode(e.target.value);
                    if (codeError) setCodeError('');
                  }}
                  placeholder="안내받은 가입코드를 입력하세요"
                  autoComplete="off"
                  className="w-full px-4 py-3 text-sm font-mono font-semibold text-slate-900 bg-[#F8FAF9] border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-[#10B981]"
                />
                {codeError && (
                  <div className="mt-2 flex items-start gap-1.5 text-xs text-rose-600">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{codeError}</span>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onCloseDownload}
                  className="px-4 py-3 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#10B981] hover:bg-[#059669] rounded-lg transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>확인 및 다운로드</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Download Complete Centered Notice Popup */}
      {isCompleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="download-complete-title"
          onClick={onCloseComplete}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-8 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#063729] text-[#10B981] flex items-center justify-center mb-4">
              <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
            </div>

            <p className="text-xs font-bold tracking-wider text-[#10B981] uppercase mb-1">
              그린 증권 (GREEN SECURITIES)
            </p>
            <h2 id="download-complete-title" className="text-xl font-bold text-[#063729]">
              HTS 설치 파일 다운로드가 시작되었습니다
            </h2>

            <div className="mt-4 rounded-xl bg-[#F8FAF9] border border-slate-200 p-5 text-sm leading-relaxed text-slate-700 text-left">
              브라우저 우측 상단에 내려받은 설치 파일을 실행하여 HTS 설치를 완료해 주세요. 설치 후 회원가입을 진행하시면 안전 거래를 위한 본사 승인 절차가 진행되며, 접수 후 약 5분~30분 이내에 승인 완료 후 즉시 이용하실 수 있습니다. 감사합니다.
            </div>

            <div className="mt-6 flex items-center justify-center">
              <button
                type="button"
                onClick={onCloseComplete}
                className="px-6 py-2.5 text-sm font-bold text-white bg-[#063729] hover:bg-[#0A4A38] rounded-lg transition-colors cursor-pointer"
              >
                확인
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-400">
              안내 창 바깥 영역을 클릭하시면 창이 닫힙니다.
            </p>
          </div>
        </div>
      )}

      {/* 3. 5-Step Visual Install Guide Modal (with EditableImage support) */}
      {isGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-modal-title"
          onClick={onCloseGuide}
        >
          <div
            className="w-full max-w-3xl h-full sm:h-auto max-h-screen sm:max-h-[90vh] flex flex-col rounded-none sm:rounded-2xl bg-white border-0 sm:border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#063729] px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between text-white shrink-0">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-[#34D399] uppercase">
                  INSTALLATION GUIDE
                </p>
                <h2 id="guide-modal-title" className="text-lg sm:text-xl font-bold mt-0.5">
                  그린 증권 HTS 5단계 설치 가이드
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseGuide}
                aria-label="설치 가이드 닫기"
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="px-4 pb-5 pt-0 sm:p-6 overflow-y-auto space-y-5">
              {/* Visual Banner Image Slot (editable by admin) */}
              <div className="-mx-4 w-[calc(100%+2rem)] sm:mx-0 sm:w-full aspect-video sm:aspect-[21/7] rounded-none sm:rounded-xl overflow-hidden border-b sm:border border-slate-200 bg-[#063729]">
                <EditableImage
                  slotId="install_guide_banner"
                  defaultSrc="/src/assets/images/hts_trading_desk_1796653228922.jpg"
                  alt="그린 증권 HTS 설치 안내 화면"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Visual 5-Step Flow Diagram */}
              <div className="hidden sm:grid grid-cols-5 gap-2 pb-2">
                {INSTALL_STEPS.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.step} className="relative flex flex-col items-center text-center">
                      <div className="w-12 h-12 rounded-xl bg-[#063729] text-[#10B981] flex items-center justify-center border border-[#10B981]/30">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <span className="mt-2 text-[11px] font-mono font-bold text-[#10B981]">
                        STEP {item.step}
                      </span>
                      <span className="mt-0.5 text-xs font-semibold text-slate-800 leading-tight px-1">
                        {item.title.split(' ')[0]} {item.title.split(' ')[1]}
                      </span>
                      {idx < INSTALL_STEPS.length - 1 && (
                        <div
                          className="hidden sm:block absolute top-6 left-[calc(50%+26px)] w-[calc(100%-52px)] h-[2px] bg-slate-200"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3">
                {INSTALL_STEPS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="flex items-start gap-4 p-4 rounded-xl bg-[#F8FAF9] border border-slate-200"
                    >
                      <div className="w-10 h-10 rounded-lg bg-[#063729] text-[#10B981] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-[#10B981]">
                            {item.step}.
                          </span>
                          <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                        </div>
                        <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-slate-500">
                설치 문의: 그린 증권 고객지원센터 1588-7900
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onCloseGuide}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  닫기
                </button>
                <button
                  type="button"
                  onClick={onOpenDownloadFromOther}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#10B981] hover:bg-[#059669] rounded-lg transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>HTS다운로드</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Event Detail Modal (Visitor View + Full Admin CMS Editing Inside Modal) */}
      {activeEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
          onClick={onCloseEvent}
        >
          <div
            className="w-full max-w-3xl h-full sm:h-auto max-h-screen sm:max-h-[90vh] flex flex-col rounded-none sm:rounded-2xl bg-white border-0 sm:border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Image */}
            <div className="relative aspect-video w-full bg-[#063729] shrink-0 overflow-hidden group">
              {!eventImgFailed ? (
                <img
                  src={activeEvent.image}
                  alt={activeEvent.title}
                  referrerPolicy="no-referrer"
                  onError={() => setEventImgFailed(true)}
                  className="w-full h-full object-cover block"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#34D399] font-bold">
                  {activeEvent.category}
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

              {isAdmin && (
                <>
                  <input
                    ref={heroEventImgInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadHeroEventImg}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => heroEventImgInputRef.current?.click()}
                    className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold shadow-lg cursor-pointer"
                  >
                    {uploadingDetailImg ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>대표 이미지 변경</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={onCloseEvent}
                aria-label="이벤트 상세 팝업 닫기"
                className="absolute top-4 right-4 w-9 h-9 rounded-lg bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="absolute bottom-4 left-6 right-6 text-white">
                <div className="flex items-center gap-2 text-xs text-white/80 mb-1">
                  <span className="font-semibold text-[#34D399]">{activeEvent.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{activeEvent.period}</span>
                </div>
                <h2 id="event-modal-title" className="text-lg sm:text-xl font-bold leading-snug">
                  {activeEvent.title}
                </h2>
              </div>
            </div>

            <div className="px-4 py-5 sm:p-6 overflow-y-auto space-y-6">
              {/* Admin Metadata & Detail Images Gallery Controls */}
              {isAdmin && draftEvent && (
                <div className="rounded-xl bg-emerald-50/70 border border-[#10B981]/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#063729]">
                      관리자 이벤트 상세 편집
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        ref={detailImgInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAddDetailImg}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => detailImgInputRef.current?.click()}
                        disabled={uploadingDetailImg}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-[#063729] hover:bg-[#0A4A38] rounded-md cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
                        <span>상세 이미지 추가</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={draftEvent.title}
                      onChange={(e) => setDraftEvent({ ...draftEvent, title: e.target.value })}
                      placeholder="이벤트 제목"
                      className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={draftEvent.period}
                      onChange={(e) => setDraftEvent({ ...draftEvent, period: e.target.value })}
                      placeholder="진행 기간"
                      className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {/* Additional Detail Images (if added by admin) */}
              {activeEvent.detailImages && activeEvent.detailImages.length > 0 && (
                <div className="-mx-4 sm:mx-0 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeEvent.detailImages.map((imgUrl, idx) => (
                    <div
                      key={`${imgUrl}-${idx}`}
                      className="relative rounded-none sm:rounded-xl overflow-hidden border-y sm:border border-slate-200 bg-slate-100"
                    >
                      <img
                        src={imgUrl}
                        alt={`${activeEvent.title} 상세 이미지 ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-48 sm:h-44 object-cover block"
                      />
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleRemoveDetailImg(idx)}
                          aria-label="상세 이미지 삭제"
                          className="absolute top-2 right-2 p-1.5 rounded-md bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Detailed Event Copy (Editable in admin mode) */}
              {isAdmin && draftEvent ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#063729]">설명 문구 수정</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftEvent({
                          ...draftEvent,
                          fullDescription: [...draftEvent.fullDescription, '새 안내 문구를 입력하세요.'],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#10B981] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>문단 추가</span>
                    </button>
                  </div>
                  {draftEvent.fullDescription.map((para, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <textarea
                        rows={2}
                        value={para}
                        onChange={(e) => {
                          const next = [...draftEvent.fullDescription];
                          next[i] = e.target.value;
                          setDraftEvent({ ...draftEvent, fullDescription: next });
                        }}
                        className="flex-1 px-3 py-2 text-xs sm:text-sm bg-[#F8FAF9] border border-slate-300 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraftEvent({
                            ...draftEvent,
                            fullDescription: draftEvent.fullDescription.filter((_, idx) => idx !== i),
                          })
                        }
                        aria-label="문단 삭제"
                        className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
                  {activeEvent.fullDescription.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
              )}

              {/* Benefit Tier Comparison Table (Editable in admin mode) */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-[#063729]">서비스 사양 비교 표</h3>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={handleAddTier}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-[#10B981] hover:bg-[#059669] rounded-md cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>항목 행 추가</span>
                    </button>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#063729] text-white">
                        <th className="py-2.5 px-3.5 font-semibold">구분</th>
                        <th className="py-2.5 px-3.5 font-semibold">운영 기준</th>
                        <th className="py-2.5 px-3.5 font-semibold">제공 사양</th>
                        <th className="py-2.5 px-3.5 font-semibold text-right">적용 대상</th>
                        {isAdmin && <th className="py-2.5 px-2 text-center w-10">삭제</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white tabular-nums">
                      {activeEvent.tiers.map((row, idx) =>
                        isAdmin ? (
                          <tr key={idx}>
                            <td className="p-2">
                              <input
                                type="text"
                                value={row.grade}
                                onChange={(e) => handleUpdateTier(idx, 'grade', e.target.value)}
                                className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={row.condition}
                                onChange={(e) => handleUpdateTier(idx, 'condition', e.target.value)}
                                className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={row.benefit}
                                onChange={(e) => handleUpdateTier(idx, 'benefit', e.target.value)}
                                className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={row.limit}
                                onChange={(e) => handleUpdateTier(idx, 'limit', e.target.value)}
                                className="w-full px-2 py-1 text-xs border border-slate-300 rounded text-right"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveTier(idx)}
                                aria-label="행 삭제"
                                className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        ) : (
                          <tr key={row.grade} className="hover:bg-[#F8FAF9]">
                            <td className="py-2.5 px-3.5 font-bold text-[#063729] whitespace-nowrap">
                              {row.grade}
                            </td>
                            <td className="py-2.5 px-3.5 text-slate-700">{row.condition}</td>
                            <td className="py-2.5 px-3.5 font-semibold text-[#10B981]">
                              {row.benefit}
                            </td>
                            <td className="py-2.5 px-3.5 text-right text-slate-500 whitespace-nowrap">
                              {row.limit}
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                유의사항: {activeEvent.caution}
              </p>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleApplyEventDraft(true)}
                  disabled={savingEvent}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#063729] hover:bg-[#0A4A38] rounded-lg cursor-pointer"
                >
                  {savingEvent ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
                  )}
                  <span>이벤트 변경사항 Firestore 저장</span>
                </button>
              )}
              <button
                type="button"
                onClick={onCloseEvent}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                닫기
              </button>
              <button
                type="button"
                onClick={onOpenDownloadFromOther}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#10B981] hover:bg-[#059669] rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>HTS다운로드</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
