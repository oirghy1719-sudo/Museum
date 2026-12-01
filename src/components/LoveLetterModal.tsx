import React from 'react';
import { Heart, X } from 'lucide-react';
import { Translations } from '../i18n/translations';

interface LoveLetterModalProps {
  title: string;
  body: string;
  senderName: string;
  recipientName: string;
  t: Translations;
  onClose: () => void;
}

export const LoveLetterModal: React.FC<LoveLetterModalProps> = ({
  title,
  body,
  senderName,
  recipientName,
  t,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.loveLetterDesk}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-md bg-[#fdfaf2] border-2 border-[#d9c49e] shadow-2xl p-7 sm:p-10 transition-transform duration-300"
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

        <div className="flex items-center gap-2 text-xs font-medium text-[#a0845c] tracking-wide">
          <Heart className="w-3.5 h-3.5 fill-[#c83b5c] text-[#c83b5c]" />
          <span>{t.loveLetterDesk}</span>
        </div>

        <h2 className="mt-3 font-serif-display text-3xl font-semibold text-stone-900">
          {title}
        </h2>
        <p className="mt-1 text-xs text-stone-500">
          Dear {recipientName},
        </p>

        <div className="mt-5 max-h-[48vh] overflow-y-auto pr-1 text-sm sm:text-base text-stone-700 leading-relaxed whitespace-pre-line font-serif-display">
          {body}
        </div>

        <div className="mt-7 pt-4 border-t border-[#e8dcc8] flex items-center justify-between">
          <span className="font-serif-display text-xl italic text-[#9b2b48]">
            — {senderName}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-[#c83b5c] text-white text-xs font-medium hover:bg-[#b12f4f] cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
