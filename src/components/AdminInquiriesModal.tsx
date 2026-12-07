import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Loader2, RefreshCw, Trash2, X } from 'lucide-react';
import { deleteInquiry, fetchInquiries, updateInquiryStatus } from '../lib/firebase';
import type { InquiryRecord } from '../types/market';
import { useCms } from './CmsContext';

interface AdminInquiriesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminInquiriesModal: React.FC<AdminInquiriesModalProps> = ({ isOpen, onClose }) => {
  const { isAdmin } = useCms();
  const [items, setItems] = useState<InquiryRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchInquiries();
      setItems(list);
    } catch (err) {
      console.error('Failed to load inquiries:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !isAdmin) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    load();
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, isAdmin, load]);

  if (!isOpen || !isAdmin) return null;

  const handleToggle = async (item: InquiryRecord) => {
    const next = item.status === 'pending' ? 'completed' : 'pending';
    await updateInquiryStatus(item.id, next);
    setItems((prev) => prev.map((row) => (row.id === item.id ? { ...row, status: next } : row)));
  };

  const handleDelete = async (id: string) => {
    await deleteInquiry(id);
    setItems((prev) => prev.filter((row) => row.id !== id));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiries-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[86vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#063729] px-6 py-4 flex items-center justify-between text-white shrink-0">
          <div>
            <h2 id="inquiries-modal-title" className="text-base font-bold">
              고객 1:1 원격·이용문의함
            </h2>
            <p className="text-xs text-white/70 mt-0.5">
              접수 총 {items.length}건 · 대기 {items.filter((i) => i.status === 'pending').length}건
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>새로고침</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="고객 문의함 닫기"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-[#F8FAF9]">
          {loading && items.length === 0 ? (
            <div className="py-14 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#10B981]" aria-hidden="true" />
              <span>문의 내역을 불러오는 중입니다...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-14 text-center text-sm text-slate-500">
              접수된 고객 문의가 없습니다.
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-white border border-slate-200 p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-bold text-[#063729] text-sm">{item.name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-700">{item.contact}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#10B981]">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.createdAtText}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(item)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer ${
                        item.status === 'completed'
                          ? 'bg-emerald-50 text-[#10B981] border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {item.status === 'completed' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>답변완료</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>접수대기</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label="문의 삭제"
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {item.message}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
