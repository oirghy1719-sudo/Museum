import React, { useMemo, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { motion } from 'motion/react';
import { formatExhibitionDate, getMemoryPhotoUrl } from '../lib/supabase';
import { MemoryRecord } from '../types/museum';

interface TimelineViewProps {
  memories: MemoryRecord[];
  onSelectMemory: (index: number) => void;
}

interface TimelineItemProps {
  memory: MemoryRecord;
  globalIndex: number;
  isRightOnDesktop: boolean;
  onOpen: () => void;
}

const TimelineEntry: React.FC<TimelineItemProps> = ({
  memory,
  globalIndex,
  isRightOnDesktop,
  onOpen,
}) => {
  const [imgError, setImgError] = useState(false);
  const url = getMemoryPhotoUrl(memory.image_path);
  const formattedDate = formatExhibitionDate(memory.date);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="relative pl-8 md:pl-0 md:grid md:grid-cols-2 md:gap-10 items-center"
    >
      {/* Corridor Milestone Node */}
      <span
        aria-hidden="true"
        className="absolute left-[-5px] md:left-1/2 md:-translate-x-1/2 top-7 w-2.5 h-2.5 rounded-full bg-[#D14468] ring-4 ring-[#EFEAE1]"
      />

      {/* Exhibit Card */}
      <div className={isRightOnDesktop ? 'md:order-2' : 'md:order-1 md:text-right'}>
        <button
          type="button"
          onClick={onOpen}
          className="group w-full text-left bg-[#FBF9F4] border border-[#DFD7C8] rounded-md overflow-hidden shadow-xs transition-transform duration-300 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D14468]"
        >
          <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr] items-stretch">
            {/* Obsidian-framed inset */}
            <div className="relative bg-[#181718] p-3 flex items-center justify-center overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 museum-spotlight opacity-80"
              />
              <div className="relative w-full aspect-[4/3] sm:aspect-auto sm:h-36 bg-[#FAF6EE] p-1.5 shadow-md">
                {url && !imgError ? (
                  <img
                    src={url}
                    alt={memory.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#262322] text-[#A69C8E]">
                    <ImageOff className="w-5 h-5 opacity-60" aria-hidden="true" />
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 sm:p-5 flex flex-col justify-between gap-2 text-left">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#7B7267] tabular-nums">
                  <span>Exhibit {String(globalIndex + 1).padStart(2, '0')}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={memory.date}>{formattedDate}</time>
                </div>
                <h4 className="mt-1 font-serif-display text-2xl font-semibold text-[#181617] group-hover:text-[#D14468] transition-colors">
                  {memory.title}
                </h4>
                {memory.caption && (
                  <p className="mt-1.5 text-sm text-[#5B534B] leading-relaxed line-clamp-3">
                    {memory.caption}
                  </p>
                )}
              </div>
            </div>
          </div>
        </button>
      </div>

      {/* Opposite Corridor Date Marker (Desktop) */}
      <div
        className={`hidden md:flex flex-col justify-center ${
          isRightOnDesktop
            ? 'md:order-1 md:items-end md:text-right pr-2'
            : 'md:order-2 md:items-start md:text-left pl-2'
        }`}
      >
        <span className="font-serif-display text-2xl italic text-[#7B7267] tabular-nums">
          {formattedDate}
        </span>
      </div>
    </motion.div>
  );
};

export const TimelineView: React.FC<TimelineViewProps> = ({
  memories,
  onSelectMemory,
}) => {
  const yearGroups = useMemo(() => {
    const groups: Array<{ year: string; items: Array<{ memory: MemoryRecord; index: number }> }> = [];
    memories.forEach((memory, index) => {
      const year = memory.date?.slice(0, 4) || 'Undated';
      const existing = groups.find((g) => g.year === year);
      if (existing) {
        existing.items.push({ memory, index });
      } else {
        groups.push({ year, items: [{ memory, index }] });
      }
    });
    return groups;
  }, [memories]);

  return (
    <div className="relative space-y-14 py-4">
      {yearGroups.map((group, wingIdx) => (
        <section key={group.year} aria-label={`Year ${group.year}`} className="space-y-8">
          <div className="flex items-center gap-4">
            <span className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#181617] tabular-nums">
              {group.year}
            </span>
            <div className="h-px flex-1 bg-[#D8CFC0]" />
            <span className="text-xs text-[#7B7267] tabular-nums">
              Wing {String(wingIdx + 1).padStart(2, '0')} · {group.items.length}{' '}
              {group.items.length === 1 ? 'Exhibit' : 'Exhibits'}
            </span>
          </div>

          <div className="relative space-y-8 before:content-[''] before:absolute before:left-0 md:before:left-1/2 before:top-2 before:bottom-2 before:w-px before:bg-[#D5CCC0]">
            {group.items.map(({ memory, index }) => (
              <TimelineEntry
                key={memory.id}
                memory={memory}
                globalIndex={index}
                isRightOnDesktop={index % 2 === 1}
                onOpen={() => onSelectMemory(index)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};
