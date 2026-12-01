import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { Translations } from '../i18n/translations';

interface MemoryJarModalProps {
  notes: string[];
  t: Translations;
  onClose: () => void;
}

export const MemoryJarModal: React.FC<MemoryJarModalProps> = ({
  notes,
  t,
  onClose,
}) => {
  const [noteIdx, setNoteIdx] = useState(() =>
    notes.length > 0 ? Math.floor(Math.random() * notes.length) : 0
  );

  const pickNext = () => {
    if (notes.length <= 1) return;
    let next = Math.floor(Math.random() * notes.length);
    if (next === noteIdx) next = (noteIdx + 1) % notes.length;
    setNoteIdx(next);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.memoryJar}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-xl bg-[#fbf8f3] border border-[#dccbb0] shadow-2xl p-7 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:bg-stone-200/70 hover:text-stone-700 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-11 h-11 mx-auto rounded-full bg-[#fcecef] text-[#c83b5c] flex items-center justify-center">
          <Sparkles className="w-5 h-5" />
        </div>

        <h2 className="mt-3 font-serif-display text-2xl font-semibold text-stone-900">
          {t.memoryJar}
        </h2>

        <div className="mt-5 p-5 rounded-lg bg-[#fffdf9] border border-[#e8dcc8] shadow-xs">
          <p className="font-serif-display text-xl text-stone-800 leading-relaxed">
            “{notes[noteIdx] || 'Every day with you is a favorite memory.'}”
          </p>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={pickNext}
            className="px-5 py-2 rounded-full bg-[#c83b5c] hover:bg-[#b12e4e] text-white text-xs font-medium transition-colors cursor-pointer"
          >
            {t.pullAnotherNote}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-100 text-xs font-medium transition-colors cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
