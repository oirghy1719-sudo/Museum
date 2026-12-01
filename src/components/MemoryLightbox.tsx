import React from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { MemoryExhibit } from '../types/museum';

interface MemoryLightboxProps {
  memories: MemoryExhibit[];
  activeIndex: number;
  t: Translations;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
}

export const MemoryLightbox: React.FC<MemoryLightboxProps> = ({
  memories,
  activeIndex,
  t,
  onChangeIndex,
  onClose,
}) => {
  const memory = memories[activeIndex];
  if (!memory) return null;

  const prev = () => onChangeIndex((activeIndex - 1 + memories.length) % memories.length);
  const next = () => onChangeIndex((activeIndex + 1) % memories.length);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={memory.title}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-[#faf6ef] border border-[#d9cbb5] shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-[1.15fr_1fr] rounded-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/95 text-stone-700 hover:text-stone-950 flex items-center justify-center shadow-sm cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="bg-[#f0e9dd] flex items-center justify-center p-5 min-h-[280px] max-h-[70vh]">
          <div className="p-2.5 bg-white border-2 border-[#d7b778] shadow-md max-h-full">
            <img
              src={memory.imageUrl}
              alt={memory.title}
              referrerPolicy="no-referrer"
              className="max-h-[55vh] w-auto object-contain"
            />
          </div>
        </div>

        <div className="p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#9a8466] tracking-wide tabular-nums">
              <span>0{activeIndex + 1}</span>
              <span aria-hidden="true">·</span>
              <span>{memory.date}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{memory.frameStyle}</span>
            </div>
            <h3 className="mt-3 font-serif-display text-3xl font-semibold text-stone-900 leading-tight">
              {memory.title}
            </h3>
            <p className="mt-4 text-sm sm:text-base text-stone-600 leading-relaxed">
              {memory.caption}
            </p>
          </div>

          <div className="mt-8 pt-4 border-t border-[#e6dac6] flex items-center justify-between">
            <button
              type="button"
              onClick={prev}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-200/70 rounded-md transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              {t.previous}
            </button>
            <span className="text-xs text-stone-400 tabular-nums">
              {activeIndex + 1} / {memories.length}
            </span>
            <button
              type="button"
              onClick={next}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-200/70 rounded-md transition-colors cursor-pointer"
            >
              {t.next}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
