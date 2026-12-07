import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { useCms } from './CmsContext';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'dark' }) => {
  const { isAdmin, settings, uploadAndSetLogo } = useCms();
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isLightText = variant === 'light';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadAndSetLogo(file);
    } catch (err) {
      console.error('Logo upload error:', err);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
      <a
        href="#top"
        className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded-md"
        aria-label="그린 증권 홈으로 이동"
      >
        {settings.logoUrl ? (
          <img
            src={settings.logoUrl}
            alt="그린 증권 로고"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-contain shrink-0"
          />
        ) : (
          <svg
            width="30"
            height="30"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0"
            aria-hidden="true"
          >
            <rect width="32" height="32" rx="8" fill={isLightText ? '#10B981' : '#063729'} />
            <path
              d="M8.5 21.5L13.8 15.8L17.4 18.6L23.5 11.2"
              stroke={isLightText ? '#063729' : '#10B981'}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M19.5 11.2H23.5V15.2"
              stroke={isLightText ? '#063729' : '#10B981'}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        <span
          className={`text-[18px] font-bold tracking-tight ${
            isLightText ? 'text-white' : 'text-[#063729]'
          }`}
        >
          그린 증권
        </span>
      </a>

      {isAdmin && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold rounded border transition-colors cursor-pointer ${
              isLightText
                ? 'bg-white/10 hover:bg-white/20 text-[#34D399] border-white/20'
                : 'bg-[#F8FAF9] hover:bg-emerald-50 text-[#063729] border-[#10B981]/40'
            }`}
          >
            {uploading ? (
              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="w-3 h-3" aria-hidden="true" />
            )}
            <span>로고 변경</span>
          </button>
        </>
      )}
    </div>
  );
};
