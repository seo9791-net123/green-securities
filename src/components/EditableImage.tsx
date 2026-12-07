import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { useCms } from './CmsContext';

interface EditableImageProps {
  slotId: string;
  defaultSrc: string;
  alt: string;
  className?: string;
  folder?: 'images' | 'events';
  fallback?: React.ReactNode;
}

export const EditableImage: React.FC<EditableImageProps> = ({
  slotId,
  defaultSrc,
  alt,
  className = '',
  folder = 'images',
  fallback,
}) => {
  const { isAdmin, settings, uploadAndSetImage } = useCms();
  const [failed, setFailed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const src = settings.imageOverrides[slotId] || defaultSrc;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadAndSetImage(slotId, file, folder);
      setFailed(false);
    } catch (err) {
      console.error('Image upload failed:', err);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="relative w-full h-full group">
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={className}
        />
      ) : (
        fallback || (
          <div className="w-full h-full flex items-center justify-center bg-[#04281E] text-xs text-white/60">
            {alt}
          </div>
        )
      )}

      {isAdmin && (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
            className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#10B981] text-white text-xs font-bold shadow-lg">
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>업로드 중...</span>
                </>
              ) : (
                <>
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>이미지 변경</span>
                </>
              )}
            </span>
          </button>
        </>
      )}
    </div>
  );
};
