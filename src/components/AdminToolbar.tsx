import React, { useRef, useState } from 'react';
import {
  FileSpreadsheet,
  ImagePlus,
  Loader2,
  LogOut,
  MessageSquareText,
  Save,
  Settings,
} from 'lucide-react';
import { useCms } from './CmsContext';

interface AdminToolbarProps {
  onOpenVisitorLogs: () => void;
  onOpenInquiries: () => void;
  onOpenSettings: () => void;
}

export const AdminToolbar: React.FC<AdminToolbarProps> = ({
  onOpenVisitorLogs,
  onOpenInquiries,
  onOpenSettings,
}) => {
  const {
    isAdmin,
    dirty,
    saving,
    saveStatusText,
    uploadAndSetLogo,
    saveAllChanges,
    logoutAdmin,
  } = useCms();
  const [logoUploading, setLogoUploading] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  if (!isAdmin) return null;

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      await uploadAndSetLogo(file);
    } catch (err) {
      console.error('Logo upload error:', err);
    } finally {
      setLogoUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="bg-[#04281E] text-white border-b border-[#10B981]/40 sticky top-0 z-50">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-bold text-[#34D399] whitespace-nowrap">
            관리자 CMS (root)
          </span>
          <span className="hidden md:inline text-white/65">
            문구 드래그 시 서식 툴바 · 이미지 호버 시 교체 · 상하단 로고 및 파비콘 동시 변경
          </span>
          {saveStatusText && (
            <span className="font-semibold text-[#34D399]">{saveStatusText}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            onChange={handleLogoFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            disabled={logoUploading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            {logoUploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
            )}
            <span>로고 변경</span>
          </button>

          <button
            type="button"
            onClick={onOpenInquiries}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <MessageSquareText className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
            <span>고객 문의함</span>
          </button>

          <button
            type="button"
            onClick={onOpenVisitorLogs}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
            <span>방문자 로그</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="다운로드 경로 및 가입코드 설정"
            aria-label="다운로드 경로 및 가입코드 설정"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
            <span>환경설정</span>
          </button>

          <button
            type="button"
            onClick={saveAllChanges}
            disabled={saving}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md font-bold transition-colors whitespace-nowrap cursor-pointer ${
              dirty
                ? 'bg-[#10B981] hover:bg-[#059669] text-white'
                : 'bg-[#10B981]/80 hover:bg-[#10B981] text-white'
            }`}
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>변경사항 전체 저장</span>
          </button>

          <button
            type="button"
            onClick={logoutAdmin}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-rose-600/80 hover:bg-rose-600 text-white font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>로그아웃</span>
          </button>
        </div>
      </div>
    </div>
  );
};
