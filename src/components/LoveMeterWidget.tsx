import React, { useId, useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import { LanguageCode, LoveMeterProgress } from '../types/museum';

interface LoveMeterWidgetProps {
  language: LanguageCode;
  progress: LoveMeterProgress;
  percent: number;
  totalFrames: number;
  isEditMode?: boolean;
  onEnterSecretRoom: () => void;
}

export const LoveMeterWidget: React.FC<LoveMeterWidgetProps> = ({
  language,
  progress,
  percent,
  totalFrames,
  isEditMode = false,
  onEnterSecretRoom,
}) => {
  const [open, setOpen] = useState(false);
  const clipId = useId();
  const t = getTranslations(language);
  const unlocked = percent >= 100;
  const clampedPct = Math.max(0, Math.min(100, Math.round(percent)));
  const fillY = 24 - (clampedPct / 100) * 20;

  return (
    <div className="fixed top-16 right-3 sm:right-5 z-20 flex flex-col items-end">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`${t.loveMeterTitle}: ${clampedPct}%`}
        aria-expanded={open}
        className={`relative w-11 h-11 rounded-full bg-[#fbf8f3] border shadow-md flex items-center justify-center cursor-pointer transition-transform hover:scale-105 ${
          unlocked ? 'border-[#d4a64a]' : 'border-[#d8cfc0]'
        }`}
      >
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <defs>
            <clipPath id={clipId}>
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </clipPath>
          </defs>
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            fill="#efe5e2"
          />
          <g clipPath={`url(#${clipId})`}>
            <rect
              x="0"
              y={fillY}
              width="24"
              height="24"
              fill={unlocked ? '#d43a63' : '#c83b5c'}
              className="transition-all duration-500 ease-out"
            />
          </g>
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            fill="none"
            stroke={unlocked ? '#c99738' : '#b8838f'}
            strokeWidth="1.4"
          />
        </svg>

        {unlocked && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#d4a64a] text-[#181617] flex items-center justify-center shadow-xs animate-pulse">
            <Sparkles className="w-2.5 h-2.5" />
          </span>
        )}
      </button>

      {open && (
        <div className="mt-2 w-64 rounded-2xl bg-[#fbf8f3] border border-[#DFD7C8] shadow-xl p-4 text-[#181617]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-serif-display text-xl font-semibold leading-tight">
                {t.loveMeterTitle}
              </p>
              <p className="text-[11px] text-[#6E655B] mt-0.5">{t.loveMeterSubtitle}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold tabular-nums text-[#c83b5c]">
                {clampedPct}%
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t.close}
                className="w-6 h-6 rounded-full hover:bg-[#EFEAE1] text-[#5B534B] flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-2.5 h-2 w-full rounded-full bg-[#EAE2D6] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#c83b5c] transition-all duration-500"
              style={{ width: `${clampedPct}%` }}
            />
          </div>

          <ul className="mt-3 space-y-1.5 text-xs">
            {totalFrames > 0 && (
              <li className="flex items-center gap-2 text-[#4A433C]">
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                    progress.visitedFrameIds.length >= totalFrames
                      ? 'bg-[#c83b5c] text-white'
                      : 'bg-[#EAE2D6] text-transparent'
                  }`}
                >
                  <Check className="w-2.5 h-2.5" />
                </span>
                <span>
                  {t.loveMeterFrames(
                    Math.min(progress.visitedFrameIds.length, totalFrames),
                    totalFrames
                  )}
                </span>
              </li>
            )}

            {isEditMode && (
              <>
                <li className="flex items-center gap-2 text-[#4A433C]">
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                      progress.danced
                        ? 'bg-[#c83b5c] text-white'
                        : 'bg-[#EAE2D6] text-transparent'
                    }`}
                  >
                    <Check className="w-2.5 h-2.5" />
                  </span>
                  <span>{t.loveMeterDance}</span>
                </li>

                <li className="flex items-center gap-2 text-[#4A433C]">
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                      progress.customized
                        ? 'bg-[#c83b5c] text-white'
                        : 'bg-[#EAE2D6] text-transparent'
                    }`}
                  >
                    <Check className="w-2.5 h-2.5" />
                  </span>
                  <span>{t.loveMeterCustomize}</span>
                </li>

                <li className="flex items-center gap-2 text-[#4A433C]">
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                      progress.proposed
                        ? 'bg-[#c83b5c] text-white'
                        : 'bg-[#EAE2D6] text-transparent'
                    }`}
                  >
                    <Check className="w-2.5 h-2.5" />
                  </span>
                  <span>{t.loveMeterSurprise}</span>
                </li>
              </>
            )}
          </ul>

          {unlocked && isEditMode && (
            <div className="mt-3 pt-3 border-t border-[#EAE2D6] space-y-2">
              <p className="text-[11px] font-semibold text-[#9a7221] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{t.loveMeterUnlocked}</span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onEnterSecretRoom();
                }}
                className="w-full min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#181718] hover:bg-[#2c2a2c] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                {t.visitSecretRoom}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
