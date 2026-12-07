import React, { useEffect, useRef, useState } from 'react';
import { Bold, Link2, Underline } from 'lucide-react';
import { sanitizeCmsHtml } from '../lib/sanitizeHtml';
import { useCms } from './CmsContext';

const FONT_OPTIONS = [
  { label: '기본 서체', value: '"Plus Jakarta Sans", "Noto Sans KR", sans-serif' },
  { label: '고딕체', value: '"Noto Sans KR", sans-serif' },
  { label: '모노스페이스', value: '"JetBrains Mono", monospace' },
  { label: '명조체', value: 'Georgia, "Noto Serif KR", serif' },
];

const SIZE_OPTIONS = ['12px', '14px', '16px', '18px', '22px', '28px', '36px', '42px'];

const COLOR_SWATCHES = ['#FFFFFF', '#063729', '#10B981', '#34D399', '#0F172A', '#DC2626', '#F59E0B'];

export const FloatingRichTextToolbar: React.FC = () => {
  const { isAdmin, updateTextOverride } = useCms();
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const savedRangeRef = useRef<Range | null>(null);
  const savedEditableElRef = useRef<HTMLElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isAdmin) {
      setVisible(false);
      return;
    }

    const updateSelection = () => {
      const activeEl = document.activeElement;
      if (toolbarRef.current && activeEl && toolbarRef.current.contains(activeEl)) {
        return;
      }

      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
        setVisible(false);
        setLinkOpen(false);
        return;
      }

      const range = sel.getRangeAt(0);
      const text = sel.toString().trim();
      if (!text) {
        setVisible(false);
        return;
      }

      let node: Node | null = range.commonAncestorContainer;
      let editableEl: HTMLElement | null = null;
      while (node) {
        if (node instanceof HTMLElement && node.dataset.editableId) {
          editableEl = node;
          break;
        }
        node = node.parentNode;
      }

      if (!editableEl) {
        setVisible(false);
        return;
      }

      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      savedRangeRef.current = range.cloneRange();
      savedEditableElRef.current = editableEl;

      const top = Math.max(70, rect.top - 56);
      const left = Math.min(Math.max(16, rect.left + rect.width / 2 - 210), window.innerWidth - 440);
      setCoords({ top, left });
      setVisible(true);
    };

    document.addEventListener('mouseup', updateSelection);
    document.addEventListener('keyup', updateSelection);
    return () => {
      document.removeEventListener('mouseup', updateSelection);
      document.removeEventListener('keyup', updateSelection);
    };
  }, [isAdmin]);

  const restoreRange = () => {
    const range = savedRangeRef.current;
    if (!range) return false;
    const sel = window.getSelection();
    if (!sel) return false;
    sel.removeAllRanges();
    sel.addRange(range);
    return true;
  };

  const syncEditableToCms = () => {
    const el = savedEditableElRef.current;
    if (!el || !el.dataset.editableId) return;
    const cleaned = sanitizeCmsHtml(el.innerHTML);
    updateTextOverride(el.dataset.editableId, cleaned);
  };

  const applyInlineStyle = (styleProp: 'fontFamily' | 'fontSize' | 'color', value: string) => {
    if (!restoreRange()) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const span = document.createElement('span');
    span.style[styleProp] = value;
    try {
      const contents = range.extractContents();
      span.appendChild(contents);
      range.insertNode(span);
      const newRange = document.createRange();
      newRange.selectNodeContents(span);
      sel.removeAllRanges();
      sel.addRange(newRange);
      savedRangeRef.current = newRange.cloneRange();
      syncEditableToCms();
    } catch {
      // ignore invalid cross-block boundary
    }
  };

  const execFormat = (cmd: 'bold' | 'underline') => {
    if (!restoreRange()) return;
    document.execCommand(cmd, false);
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
    syncEditableToCms();
  };

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) return;
    if (!/^(https?:\/\/|\/|#)/i.test(trimmed)) return;
    if (!restoreRange()) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const anchor = document.createElement('a');
    anchor.href = trimmed;
    if (/^https?:/i.test(trimmed)) {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }
    anchor.className = 'underline text-[#10B981]';
    try {
      const contents = range.extractContents();
      anchor.appendChild(contents);
      range.insertNode(anchor);
      syncEditableToCms();
      setLinkOpen(false);
      setVisible(false);
    } catch {
      // ignore
    }
  };

  if (!isAdmin || !visible) return null;

  return (
    <div
      ref={toolbarRef}
      style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
      className="fixed z-50 bg-[#04281E] text-white border border-white/20 rounded-xl shadow-2xl px-2.5 py-2 flex flex-wrap items-center gap-1.5"
    >
      {/* Font Family */}
      <select
        aria-label="서체 선택"
        defaultValue=""
        onChange={(e) => {
          if (e.target.value) applyInlineStyle('fontFamily', e.target.value);
        }}
        className="bg-white/10 text-white text-xs rounded-md px-2 py-1 border border-white/15 focus:outline-none cursor-pointer"
      >
        <option value="" disabled className="text-slate-900">
          서체
        </option>
        {FONT_OPTIONS.map((f) => (
          <option key={f.label} value={f.value} className="text-slate-900">
            {f.label}
          </option>
        ))}
      </select>

      {/* Font Size */}
      <select
        aria-label="글자 크기 선택"
        defaultValue=""
        onChange={(e) => {
          if (e.target.value) applyInlineStyle('fontSize', e.target.value);
        }}
        className="bg-white/10 text-white text-xs rounded-md px-2 py-1 border border-white/15 focus:outline-none cursor-pointer"
      >
        <option value="" disabled className="text-slate-900">
          크기
        </option>
        {SIZE_OPTIONS.map((s) => (
          <option key={s} value={s} className="text-slate-900">
            {s}
          </option>
        ))}
      </select>

      {/* Bold & Underline */}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => execFormat('bold')}
        title="굵게"
        className="w-7 h-7 rounded-md bg-white/10 hover:bg-[#10B981] flex items-center justify-center cursor-pointer"
      >
        <Bold className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => execFormat('underline')}
        title="밑줄"
        className="w-7 h-7 rounded-md bg-white/10 hover:bg-[#10B981] flex items-center justify-center cursor-pointer"
      >
        <Underline className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      {/* Color Swatches + Picker */}
      <div className="flex items-center gap-1 px-1 border-l border-white/15">
        {COLOR_SWATCHES.map((hex) => (
          <button
            key={hex}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyInlineStyle('color', hex)}
            style={{ backgroundColor: hex }}
            aria-label={`색상 ${hex}`}
            className="w-4 h-4 rounded-full border border-white/40 cursor-pointer"
          />
        ))}
        <input
          type="color"
          aria-label="사용자 지정 글자 색상"
          onChange={(e) => applyInlineStyle('color', e.target.value)}
          className="w-5 h-5 bg-transparent border-0 p-0 cursor-pointer"
        />
      </div>

      {/* Link Insertion */}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setLinkOpen((prev) => !prev)}
        title="링크 삽입"
        className="w-7 h-7 rounded-md bg-white/10 hover:bg-[#10B981] flex items-center justify-center cursor-pointer"
      >
        <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      {linkOpen && (
        <div className="w-full flex items-center gap-1.5 pt-1.5 mt-1 border-t border-white/15">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://..."
            className="flex-1 px-2 py-1 text-xs rounded bg-white text-slate-900 focus:outline-none"
          />
          <button
            type="button"
            onClick={applyLink}
            className="px-2.5 py-1 text-xs font-bold rounded bg-[#10B981] text-white cursor-pointer"
          >
            적용
          </button>
        </div>
      )}
    </div>
  );
};
