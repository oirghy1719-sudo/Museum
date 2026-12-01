import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { motion } from 'motion/react';
import { formatExhibitionDate, getMemoryPhotoUrl } from '../lib/supabase';
import { MemoryRecord } from '../types/museum';

interface MemoryCardProps {
  memory: MemoryRecord;
  plateNumber: number;
  featured?: boolean;
  onOpen: () => void;
}

export const MemoryCard: React.FC<MemoryCardProps> = ({
  memory,
  plateNumber,
  featured = false,
  onOpen,
}) => {
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const imageUrl = getMemoryPhotoUrl(memory.image_path);
  const formattedDate = formatExhibitionDate(memory.date);
  const plateCode = `Exhibit ${String(plateNumber).padStart(2, '0')}`;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={`group flex flex-col bg-[#FBF9F4] border border-[#DFD7C8] rounded-md overflow-hidden shadow-xs transition-transform duration-300 hover:-translate-y-1 ${
        featured ? 'md:col-span-2' : ''
      }`}
    >
      <button
        type="button"
        onClick={onOpen}
        className="text-left flex flex-col h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D14468]"
      >
        {/* Matte Obsidian Gallery Wall Bay with Overhead Spotlight */}
        <div className="relative px-5 pt-7 pb-6 sm:px-7 sm:pt-8 sm:pb-7 bg-[#181718] overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 museum-spotlight transition-opacity duration-300 group-hover:opacity-100 opacity-85"
          />

          {/* Small overhead gallery picture light fixture */}
          <div
            aria-hidden="true"
            className="mx-auto mb-3.5 w-12 h-1 rounded-full bg-[#3A3531] relative flex items-center justify-center"
          >
            <span className="w-8 h-0.5 rounded-full bg-[#FFE9C2]/75" />
          </div>

          {/* Crisp Framed Photograph */}
          <div className="relative mx-auto bg-[#FAF6EE] p-2 sm:p-2.5 shadow-xl ring-1 ring-[#2C2927]">
            <div
              className={`relative w-full overflow-hidden bg-[#272423] ${
                featured ? 'aspect-[16/10]' : 'aspect-[4/3]'
              }`}
            >
              {imageUrl && !imgError ? (
                <>
                  {!imgLoaded && (
                    <div
                      className="absolute inset-0 bg-[#2C2927]"
                      aria-hidden="true"
                    />
                  )}
                  <img
                    src={imageUrl}
                    alt={memory.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onLoad={() => setImgLoaded(true)}
                    onError={() => setImgError(true)}
                    className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
                      imgLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#2A2625] to-[#1D1B1A] text-[#D8CFC2]">
                  <ImageOff className="w-6 h-6 mb-2 opacity-60" aria-hidden="true" />
                  <span className="font-serif-display text-lg text-[#FAF6EE]">
                    {memory.title}
                  </span>
                  <span className="text-xs mt-1 tabular-nums text-[#A69C8E]">
                    {formattedDate}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* White Gallery Pedestal Placard */}
        <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-3 bg-[#FBF9F4]">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#7B7267] tabular-nums">
              <span>{plateCode}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={memory.date}>{formattedDate}</time>
            </div>

            <h3 className="mt-1.5 font-serif-display text-2xl sm:text-[1.65rem] font-semibold text-[#181617] leading-snug group-hover:text-[#D14468] transition-colors duration-200">
              {memory.title}
            </h3>

            {memory.caption && (
              <p className="mt-2 text-sm text-[#5B534B] leading-relaxed line-clamp-2">
                {memory.caption}
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-[#EAE2D6] flex items-center justify-between text-xs font-medium text-[#D14468]">
            <span>View Exhibit</span>
            <span
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </div>
        </div>
      </button>
    </motion.article>
  );
};
