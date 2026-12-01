import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { MuseumConfig } from '../types/museum';

interface ProposalOverlayProps {
  config: MuseumConfig;
  noCount: number;
  accepted: boolean;
  t: Translations;
  onClickYes: () => void;
  onClickNo: () => void;
  onClose: () => void;
}

function KawaiiCatHeartSvg({ celebrating }: { celebrating: boolean }) {
  return (
    <svg
      viewBox="0 0 220 150"
      className="w-40 h-28 mx-auto select-none"
      aria-hidden="true"
    >
      <path
        d="M42 40 C36 33 26 37 26 45 C26 53 42 62 42 62 C42 62 58 53 58 45 C58 37 48 33 42 40 Z"
        fill="#f4a6ba"
        transform="translate(8, -10) scale(0.42)"
      />
      <path
        d="M42 40 C36 33 26 37 26 45 C26 53 42 62 42 62 C42 62 58 53 58 45 C58 37 48 33 42 40 Z"
        fill="#f4a6ba"
        transform="translate(166, -6) scale(0.42)"
      />
      <path
        d="M42 40 C36 33 26 37 26 45 C26 53 42 62 42 62 C42 62 58 53 58 45 C58 37 48 33 42 40 Z"
        fill="#f8c8d4"
        transform="translate(18, 42) scale(0.32)"
      />
      <path
        d="M42 40 C36 33 26 37 26 45 C26 53 42 62 42 62 C42 62 58 53 58 45 C58 37 48 33 42 40 Z"
        fill="#f8c8d4"
        transform="translate(172, 46) scale(0.34)"
      />

      <path
        d="M74 52 L68 18 L96 38 Z"
        fill="#ffffff"
        stroke="#362c2d"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M146 52 L152 18 L124 38 Z"
        fill="#ffffff"
        stroke="#362c2d"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M77 46 L73 27 L90 39 Z" fill="#f7b9c7" />
      <path d="M143 46 L147 27 L130 39 Z" fill="#f7b9c7" />

      <ellipse
        cx="110"
        cy="82"
        rx="46"
        ry="42"
        fill="#ffffff"
        stroke="#362c2d"
        strokeWidth="3.5"
      />

      {celebrating ? (
        <>
          <path
            d="M88 73 Q93 66 98 73"
            fill="none"
            stroke="#362c2d"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M122 73 Q127 66 132 73"
            fill="none"
            stroke="#362c2d"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="93" cy="72" r="4.5" fill="#2d2425" />
          <circle cx="127" cy="72" r="4.5" fill="#2d2425" />
          <circle cx="94.5" cy="70.5" r="1.4" fill="#ffffff" />
          <circle cx="128.5" cy="70.5" r="1.4" fill="#ffffff" />
        </>
      )}

      <ellipse cx="81" cy="82" rx="7.5" ry="4.5" fill="#f59eb3" opacity="0.6" />
      <ellipse cx="139" cy="82" rx="7.5" ry="4.5" fill="#f59eb3" opacity="0.6" />

      <path
        d="M103 80 Q106.5 85 110 80 Q113.5 85 117 80"
        fill="none"
        stroke="#362c2d"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      <path
        d="M110 124 C91 112 87 95 99 91 C106 89 110 95 110 98 C110 95 114 89 121 91 C133 95 129 112 110 124 Z"
        fill="#d6385b"
        stroke="#362c2d"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      <ellipse
        cx="93"
        cy="108"
        rx="7.5"
        ry="5.5"
        transform="rotate(-18 93 108)"
        fill="#ffffff"
        stroke="#362c2d"
        strokeWidth="3"
      />
      <ellipse
        cx="127"
        cy="108"
        rx="7.5"
        ry="5.5"
        transform="rotate(18 127 108)"
        fill="#ffffff"
        stroke="#362c2d"
        strokeWidth="3"
      />
    </svg>
  );
}

export const ProposalOverlay: React.FC<ProposalOverlayProps> = ({
  config,
  noCount,
  accepted,
  t,
  onClickYes,
  onClickNo,
  onClose,
}) => {
  const [noOffset, setNoOffset] = useState({ x: 0, y: 0 });

  const subtitle =
    noCount > 0 ? config.noPrompts[(noCount - 1) % config.noPrompts.length] : '';

  const yesFontSize = Math.min(18 + noCount * 10, 58);
  const yesPadX = Math.min(36 + noCount * 34, 210);
  const yesPadY = Math.min(13 + noCount * 11, 64);
  const hideNo = noCount >= 5;

  const dodgeNo = () => {
    const angle = Math.random() * Math.PI * 2;
    const radius = 56 + Math.random() * 58;
    setNoOffset({
      x: Math.round(Math.cos(angle) * radius),
      y: Math.round(Math.sin(angle) * radius * 0.55),
    });
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={config.proposalQuestion}
    >
      <div className="relative w-full max-w-[680px] rounded-sm bg-[#fbf8f3] border-[10px] border-[#d7b778] shadow-2xl px-6 py-10 sm:px-12 sm:py-12 text-center overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className={accepted ? 'animate-float-slow' : ''}>
          <KawaiiCatHeartSvg celebrating={accepted} />
        </div>

        {accepted ? (
          <div className="mt-4 space-y-4">
            <h2 className="font-serif-display text-4xl sm:text-5xl font-semibold text-[#231f20] tracking-tight">
              {config.acceptedMessage}
            </h2>
            <p className="font-serif-display text-2xl text-stone-500">
              {config.senderName}
            </p>
            <div className="pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-full bg-[#c83b5c] text-white text-sm font-medium hover:bg-[#b12e4d] transition-colors cursor-pointer"
              >
                {t.returnToMuseum}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3">
            <h2 className="font-serif-display text-3xl sm:text-5xl font-semibold text-[#231f20] tracking-tight">
              {config.proposalQuestion}
            </h2>

            <div className="min-h-[28px] mt-2">
              {subtitle && (
                <p className="text-sm sm:text-base font-medium text-[#8d767a]">
                  {subtitle}
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 min-h-[96px]">
              <button
                type="button"
                onClick={onClickYes}
                style={{
                  fontSize: `${yesFontSize}px`,
                  paddingLeft: `${yesPadX}px`,
                  paddingRight: `${yesPadX}px`,
                  paddingTop: `${yesPadY}px`,
                  paddingBottom: `${yesPadY}px`,
                }}
                className="rounded-full bg-[#c83b5c] hover:bg-[#b43050] active:scale-95 text-white font-semibold shadow-md transition-all duration-200 leading-none cursor-pointer"
              >
                {config.yesLabel || t.yes}
              </button>

              {!hideNo && (
                <button
                  type="button"
                  onMouseEnter={dodgeNo}
                  onClick={() => {
                    onClickNo();
                    dodgeNo();
                  }}
                  style={{
                    transform: `translate3d(${noOffset.x}px, ${noOffset.y}px, 0)`,
                  }}
                  className="px-7 py-3 rounded-full bg-white border border-stone-200 text-stone-700 hover:bg-stone-100 text-base font-medium shadow-xs transition-transform duration-200 cursor-pointer"
                >
                  {config.noLabel || t.no}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
