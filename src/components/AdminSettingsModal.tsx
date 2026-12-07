import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import { uploadSiteAsset } from '../lib/firebase';
import { useCms } from './CmsContext';

interface AdminSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminSettingsModal: React.FC<AdminSettingsModalProps> = ({ isOpen, onClose }) => {
  const { isAdmin, settings, updateDownloadConfig, saveAllChanges } = useCms();
  const [downloadPath, setDownloadPath] = useState(settings.htsDownloadPath);
  const [joinCode, setJoinCode] = useState(settings.joinCode);
  const [uploadingZip, setUploadingZip] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const zipInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen || !isAdmin) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setDownloadPath(settings.htsDownloadPath);
    setJoinCode(settings.joinCode);
    setSavedNotice('');
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, isAdmin, settings.htsDownloadPath, settings.joinCode]);

  if (!isOpen || !isAdmin) return null;

  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingZip(true);
    try {
      const url = await uploadSiteAsset('installer', file);
      setDownloadPath(url);
      setSavedNotice('Firebase Storage에 .zip 파일이 업로드되었습니다.');
    } catch (err) {
      console.error('ZIP upload failed:', err);
      setSavedNotice('파일 업로드에 실패했습니다.');
    } finally {
      setUploadingZip(false);
      e.target.value = '';
    }
  };

  const handleApplyAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    updateDownloadConfig(downloadPath, joinCode);
    setSavedNotice('적용되었습니다. 상단 [변경사항 전체 저장] 또는 아래 저장 버튼을 눌러 확정하세요.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#063729] px-6 py-4 flex items-center justify-between text-white">
          <h2 id="admin-settings-title" className="text-base font-bold">
            HTS 다운로드 경로 및 가입코드 환경설정
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="환경설정 창 닫기"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleApplyAndSave} className="p-6 space-y-4">
          <div>
            <label htmlFor="cfg-join-code" className="block text-xs font-bold text-slate-700 mb-1.5">
              HTS 다운로드 가입코드 (대소문자 무관)
            </label>
            <input
              id="cfg-join-code"
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono font-semibold text-slate-900 bg-[#F8FAF9] border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="cfg-zip-path" className="block text-xs font-bold text-slate-700">
                설치 파일(.zip) 다운로드 경로 또는 URL
              </label>
              <input
                ref={zipInputRef}
                type="file"
                accept=".zip,application/zip"
                onChange={handleZipUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => zipInputRef.current?.click()}
                disabled={uploadingZip}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#10B981] hover:underline cursor-pointer"
              >
                {uploadingZip ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>새 .zip 파일 Storage 업로드</span>
              </button>
            </div>
            <input
              id="cfg-zip-path"
              type="text"
              value={downloadPath}
              onChange={(e) => setDownloadPath(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-mono text-slate-900 bg-[#F8FAF9] border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
          </div>

          {savedNotice && (
            <p className="text-xs font-semibold text-[#10B981]">{savedNotice}</p>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              닫기
            </button>
            <button
              type="submit"
              className="px-4 py-2.5 text-sm font-bold text-white bg-[#063729] hover:bg-[#0A4A38] rounded-lg cursor-pointer"
            >
              임시 적용
            </button>
            <button
              type="button"
              onClick={async () => {
                updateDownloadConfig(downloadPath, joinCode);
                await saveAllChanges();
                onClose();
              }}
              className="px-4 py-2.5 text-sm font-bold text-white bg-[#10B981] hover:bg-[#059669] rounded-lg cursor-pointer"
            >
              적용 후 Firestore 저장
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
