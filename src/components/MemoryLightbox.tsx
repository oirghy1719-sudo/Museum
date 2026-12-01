import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, ImageOff, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatExhibitionDate, getMemoryPhotoUrl } from '../lib/supabase';
import { MemoryRecord } from '../types/museum';

interface MemoryLightboxProps {
  memories: MemoryRecord[];
  activeIndex: number | null;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
}

const FLOATING_HEARTS = [
  { left: '8%', bottom: '12%', delay: '0s', size: 16 },
  { left: '16%', bottom: '24%', delay: '1.6s', size: 12 },
  { left: '84%', bottom: '16%', delay: '0.9s', size: 15 },
  { left: '91%', bottom: '32%', delay: '2.4s', size: 11 },
];

export const MemoryLightbox: React.FC<MemoryLightboxProps> = ({
  memories,
  activeIndex,
  onChangeIndex,
  onClose,
}) => {
  const [imgError, setImgError] = useState(false);

  const memory =
    activeIndex !== null && activeIndex >= 0 && activeIndex < memories.length
      ? memories[activeIndex]
      : null;

  useEffect(() => {
    setImgError(false);
  }, [activeIndex, memory?.id]);

  useEffect(() => {
    if (!memory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && memories.length > 1 && activeIndex !== null) {
        onChangeIndex((activeIndex - 1 + memories.length) % memories.length);
      } else if (e.key === 'ArrowRight' && memories.length > 1 && activeIndex !== null) {
        onChangeIndex((activeIndex + 1) % memories.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [memory, activeIndex, memories.length, onChangeIndex, onClose]);

  const handlePrev = () => {
    if (activeIndex === null || memories.length <= 1) return;
    onChangeIndex((activeIndex - 1 + memories.length) % memories.length);
  };

  const handleNext = () => {
    if (activeIndex === null || memories.length <= 1) return;
    onChangeIndex((activeIndex + 1) % memories.length);
  };

  return (
    <AnimatePresence>
      {memory && activeIndex !== null && (
        <motion.div
          key="museum-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#121112]/96 p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={memory.title}
          onClick={onClose}
        >
          {/* Subtle floating hearts inspired by the gallery finale */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
            {FLOATING_HEARTS.map((h, i) => (
              <Heart
                key={i}
                className="absolute text-[#D14468]/40 fill-[#D14468]/35 animate-drift-heart"
                style={{
                  left: h.left,
                  bottom: h.bottom,
                  width: h.size,
                  height: h.size,
                  animationDelay: h.delay,
                }}
              />
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-5xl bg-[#F7F3EC] border-[6px] border-[#1F1D1C] ring-1 ring-white/10 rounded-sm shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button (>= 44px touch target) */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close lightbox"
              className="absolute top-3 right-3 z-20 w-11 h-11 rounded-full bg-white/95 border border-[#DFD7C8] text-[#181617] hover:bg-[#EFEAE1] flex items-center justify-center shadow-sm cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <AnimatePresence mode="wait">
              <motion.div
                key={memory.id}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr]"
              >
                {/* Obsidian Spotlight Photo Frame */}
                <div className="relative bg-[#161516] flex items-center justify-center min-h-[280px] sm:min-h-[420px] lg:min-h-[540px] p-5 sm:p-8 overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 museum-spotlight"
                  />
                  {getMemoryPhotoUrl(memory.image_path) && !imgError ? (
                    <div className="relative bg-[#FAF6EE] p-2 sm:p-2.5 shadow-2xl">
                      <img
                        src={getMemoryPhotoUrl(memory.image_path)}
                        alt={memory.title}
                        referrerPolicy="no-referrer"
                        onError={() => setImgError(true)}
                        className="max-h-[64vh] w-auto max-w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center text-[#CFC6B8] p-8">
                      <ImageOff className="w-8 h-8 mb-3 opacity-60" aria-hidden="true" />
                      <p className="font-serif-display text-2xl text-white">{memory.title}</p>
                    </div>
                  )}
                </div>

                {/* Warm Ivory Exhibition Wall Placard */}
                <div className="p-6 sm:p-9 flex flex-col justify-between gap-6 bg-[#F7F3EC]">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#7B7267] tabular-nums pr-10">
                      <span>
                        Exhibit {String(activeIndex + 1).padStart(2, '0')} of{' '}
                        {String(memories.length).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={memory.date}>{formatExhibitionDate(memory.date)}</time>
                    </div>

                    <h2 className="mt-3 font-serif-display text-3xl sm:text-4xl font-semibold text-[#181617] leading-tight">
                      {memory.title}
                    </h2>

                    <div className="my-5 h-px bg-[#E1D8CA]" />

                    <p className="text-sm sm:text-base text-[#4A433C] leading-relaxed whitespace-pre-line">
                      {memory.caption || 'Preserved in our permanent collection.'}
                    </p>
                  </div>

                  {memories.length > 1 && (
                    <div className="pt-4 border-t border-[#E1D8CA] flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={handlePrev}
                        className="min-h-[44px] px-5 py-2 rounded-full border border-[#D8CFC0] bg-white hover:bg-[#EFEAE1] text-xs font-medium text-[#181617] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Previous</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleNext}
                        className="min-h-[44px] px-5 py-2 rounded-full bg-[#D14468] hover:bg-[#BC3658] text-xs font-medium text-white inline-flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
