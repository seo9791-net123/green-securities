import React, { useMemo } from 'react';
import { sanitizeCmsHtml } from '../lib/sanitizeHtml';
import { useCms } from './CmsContext';

interface EditableTextProps {
  id: string;
  defaultText: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div';
  className?: string;
}

export const EditableText: React.FC<EditableTextProps> = ({
  id,
  defaultText,
  as = 'span',
  className = '',
}) => {
  const { isAdmin, settings, updateTextOverride } = useCms();
  const savedHtml = settings.textOverrides[id];

  const sanitizedHtml = useMemo(() => {
    return savedHtml !== undefined ? sanitizeCmsHtml(savedHtml) : '';
  }, [savedHtml]);

  const handleBlur = (e: React.FocusEvent<HTMLElement>) => {
    if (!isAdmin) return;
    const cleaned = sanitizeCmsHtml(e.currentTarget.innerHTML);
    updateTextOverride(id, cleaned);
  };

  const Tag = as;

  if (savedHtml !== undefined) {
    return (
      <Tag
        data-editable-id={id}
        contentEditable={isAdmin}
        suppressContentEditableWarning
        onBlur={handleBlur}
        className={`${className} ${
          isAdmin
            ? 'outline-dashed outline-1 outline-transparent hover:outline-[#10B981]/60 focus:outline-[#10B981] rounded-sm transition-all cursor-text'
            : ''
        }`}
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
      />
    );
  }

  return (
    <Tag
      data-editable-id={id}
      contentEditable={isAdmin}
      suppressContentEditableWarning
      onBlur={handleBlur}
      className={`${className} ${
        isAdmin
          ? 'outline-dashed outline-1 outline-transparent hover:outline-[#10B981]/60 focus:outline-[#10B981] rounded-sm transition-all cursor-text'
          : ''
      }`}
    >
      {defaultText}
    </Tag>
  );
};
