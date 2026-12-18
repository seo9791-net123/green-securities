import React, { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { PLATFORM_NOTICES } from '../data/platformContent';
import type { EventItem } from '../types/market';
import { useCms } from './CmsContext';
import { EditableImage } from './EditableImage';
import { EditableText } from './EditableText';

interface EventsAndNoticesSectionProps {
  onSelectEvent: (event: EventItem) => void;
}

export const EventsAndNoticesSection: React.FC<EventsAndNoticesSectionProps> = ({
  onSelectEvent,
}) => {
  const { settings } = useCms();
  const events = settings.events;
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [expandedNoticeId, setExpandedNoticeId] = useState<string>(PLATFORM_NOTICES[0]?.id ?? '');

  const totalEvents = events.length;

  const handlePrev = () => {
    setSlideIdx((prev) => (prev - 1 + totalEvents) % Math.max(1, totalEvents));
  };

  const handleNext = () => {
    setSlideIdx((prev) => (prev + 1) % Math.max(1, totalEvents));
  };

  const orderedEvents = events.map(
    (_, offset) => events[(slideIdx + offset) % Math.max(1, totalEvents)],
  );

  return (
    <section id="events" className="py-14 lg:py-16 bg-[#F8FAF9] border-t border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-14">
        {/* Events & Benefits Slider */}
        <div>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[0.16em] text-[#10B981] uppercase mb-2">
                EVENTS &amp; BENEFITS
              </p>
              <EditableText
                id="events_section_title"
                as="h2"
                defaultText="그린 증권 이벤트 및 고객 혜택"
                className="text-2xl sm:text-3xl font-bold text-[#063729] tracking-tight [text-wrap:balance]"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 mr-2" aria-label="슬라이드 위치">
                {events.map((evt, idx) => (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`${idx + 1}번 이벤트 보기`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      slideIdx === idx ? 'w-6 bg-[#10B981]' : 'w-2 bg-slate-300 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="이전 이벤트"
                className="w-10 h-10 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="다음 이벤트"
                className="w-10 h-10 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="-mx-4 sm:mx-0 grid grid-cols-1 md:grid-cols-3 gap-6">
            {orderedEvents.map((evt, idx) => (
              <article
                key={evt.id}
                className={`rounded-none sm:rounded-2xl bg-white border-x-0 border-y sm:border overflow-hidden flex flex-col justify-between transition-all ${
                  idx === 0 ? 'border-[#10B981] shadow-sm' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="aspect-video w-full bg-[#063729] overflow-hidden">
                    <EditableImage
                      slotId={`event_card_${evt.id}`}
                      defaultSrc={evt.image}
                      alt={evt.title}
                      folder="events"
                      className="w-full h-full object-cover block"
                      fallback={
                        <div className="w-full h-full flex items-center justify-center text-sm font-semibold text-[#34D399] px-4 text-center">
                          {evt.category}
                        </div>
                      }
                    />
                  </div>

                  <div className="px-4 py-5 sm:p-6">
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                      <span className="font-semibold text-[#063729]">{evt.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{evt.period}</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 leading-snug">
                      {evt.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                      {evt.summary}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-6 pt-1 sm:px-6">
                  <button
                    type="button"
                    onClick={() => onSelectEvent(evt)}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#063729] hover:text-[#10B981] transition-colors cursor-pointer"
                  >
                    <span>자세히 보기</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Notices Board */}
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200">
            <div>
              <p className="text-xs font-bold tracking-[0.16em] text-[#10B981] uppercase mb-1">
                NOTICES
              </p>
              <EditableText
                id="notices_section_title"
                as="h2"
                defaultText="공지사항"
                className="text-xl sm:text-2xl font-bold text-[#063729]"
              />
            </div>
            <span className="text-xs text-slate-500">
              그린 증권 시스템 점검 및 시장 운영 주요 안내
            </span>
          </div>

          <div className="divide-y divide-slate-200">
            {PLATFORM_NOTICES.map((notice) => {
              const isOpen = expandedNoticeId === notice.id;
              return (
                <div key={notice.id} className="py-4">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedNoticeId((prev) => (prev === notice.id ? '' : notice.id))
                    }
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 shrink-0 tabular-nums">
                        <span className="font-semibold text-[#063729]">{notice.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{notice.date}</span>
                      </div>
                      <span className="text-sm sm:text-[15px] font-semibold text-slate-900 group-hover:text-[#10B981] transition-colors truncate">
                        {notice.title}
                      </span>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  {isOpen && (
                    <EditableText
                      id={`notice_body_${notice.id}`}
                      as="p"
                      defaultText={notice.content}
                      className="mt-3 text-sm text-slate-600 leading-relaxed pl-0 sm:pl-36 max-w-4xl"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
