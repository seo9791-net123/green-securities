import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { useCms } from './CmsContext';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({ isOpen, onClose }) => {
  const { loginAdmin } = useCms();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const idInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setUsername('');
    setPassword('');
    setError('');
    const t = window.setTimeout(() => idInputRef.current?.focus(), 60);
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('아이디와 비밀번호를 모두 입력해 주세요.');
      return;
    }
    setSubmitting(true);
    setError('');
    const res = await loginAdmin(username.trim(), password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || '아이디 또는 비밀번호가 올바르지 않습니다.');
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#063729] px-6 py-4 flex items-center justify-between text-white">
          <h2 id="admin-login-title" className="text-base font-bold">
            관리자 로그인
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="로그인 창 닫기"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="admin-id-input" className="block text-xs font-bold text-slate-700 mb-1.5">
              아이디
            </label>
            <input
              ref={idInputRef}
              id="admin-id-input"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="아이디 입력"
              autoComplete="username"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-[#F8FAF9] border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
          </div>

          <div>
            <label htmlFor="admin-pw-input" className="block text-xs font-bold text-slate-700 mb-1.5">
              비밀번호
            </label>
            <input
              id="admin-pw-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호 입력"
              autoComplete="current-password"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-[#F8FAF9] border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
          </div>

          {error && (
            <div className="flex items-start gap-1.5 text-xs text-rose-600">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 text-sm font-bold text-white bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {submitting ? '확인 중...' : '로그인하기'}
          </button>
        </form>
      </div>
    </div>
  );
};
