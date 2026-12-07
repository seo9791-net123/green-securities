import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw, Trash2, X } from 'lucide-react';
import {
  clearTodayVisitorLogs,
  fetchTodayVisitorLogs,
  getKstDateKey,
} from '../lib/firebase';
import type { VisitorLogRecord } from '../types/market';
import { useCms } from './CmsContext';

interface VisitorLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VisitorLogsModal: React.FC<VisitorLogsModalProps> = ({ isOpen, onClose }) => {
  const { isAdmin, setDailyVisitorsCount } = useCms();
  const [logs, setLogs] = useState<VisitorLogRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const items = await fetchTodayVisitorLogs();
      setLogs(items);
    } catch (err) {
      console.error('Failed to fetch visitor logs:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !isAdmin) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setConfirmClear(false);
    loadLogs();
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, isAdmin, loadLogs]);

  if (!isOpen || !isAdmin) return null;

  const handleResetAll = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setClearing(true);
    try {
      await clearTodayVisitorLogs();
      setLogs([]);
      setDailyVisitorsCount(0);
      setConfirmClear(false);
    } catch (err) {
      console.error('Failed to clear visitor logs:', err);
    } finally {
      setClearing(false);
    }
  };

  const todayKey = getKstDateKey();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="visitor-log-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[88vh] flex flex-col rounded-xl bg-white border border-slate-300 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Excel-style Top Ribbon Header (NO download button per spec) */}
        <div className="bg-[#063729] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-white shrink-0">
          <div className="flex items-center gap-3">
            <h2 id="visitor-log-sheet-title" className="text-base font-bold">
              실시간 일일방문자 접속 로그 시트
            </h2>
            <span className="text-xs font-mono text-[#34D399] tabular-nums">
              {todayKey} (KST) · 총 {logs.length}건
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadLogs}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>새로고침</span>
            </button>

            <button
              type="button"
              onClick={handleResetAll}
              disabled={clearing}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                confirmClear
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-rose-500/20 hover:bg-rose-600 text-rose-100 border border-rose-400/40'
              }`}
            >
              {clearing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{confirmClear ? '초기화 확정 클릭' : '로그 전체 초기화'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>닫기</span>
            </button>
          </div>
        </div>

        {/* Excel Spreadsheet Grid Table */}
        <div className="flex-1 overflow-auto bg-[#F8FAF9]">
          {loading && logs.length === 0 ? (
            <div className="py-16 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#10B981]" aria-hidden="true" />
              <span>Firestore 접속 로그를 불러오는 중입니다...</span>
            </div>
          ) : logs.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              금일({todayKey}) 기록된 방문자 접속 로그가 없습니다.
            </div>
          ) : (
            <table className="w-full border-collapse text-xs text-slate-800 bg-white">
              <thead className="sticky top-0 z-10 bg-[#E6EFEA] text-[#063729] font-bold">
                <tr>
                  <th className="border border-slate-300 px-3 py-2.5 text-center w-14">No.</th>
                  <th className="border border-slate-300 px-3 py-2.5 text-center w-28">접속 시간</th>
                  <th className="border border-slate-300 px-3 py-2.5 text-left w-40">접속 IP 주소</th>
                  <th className="border border-slate-300 px-3 py-2.5 text-left w-48">접속 국가 / 지역</th>
                  <th className="border border-slate-300 px-3 py-2.5 text-left w-44">접속 기기 / 브라우저</th>
                  <th className="border border-slate-300 px-3 py-2.5 text-left">유입 경로</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {logs.map((row, idx) => (
                  <tr
                    key={row.id}
                    className="odd:bg-white even:bg-[#F9FBFA] hover:bg-[#ECFDF5] transition-colors"
                  >
                    <td className="border border-slate-300 px-3 py-2 text-center font-mono text-slate-500 bg-slate-50">
                      {logs.length - idx}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-center font-mono text-slate-700 whitespace-nowrap">
                      {row.timeFormatted}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 font-mono font-semibold text-[#063729] whitespace-nowrap">
                      {row.ip}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-slate-800 whitespace-nowrap">
                      {row.locationDisplay}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-slate-700 whitespace-nowrap">
                      {row.deviceBrowser}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-slate-600 truncate max-w-[260px]">
                      {row.referrer}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
