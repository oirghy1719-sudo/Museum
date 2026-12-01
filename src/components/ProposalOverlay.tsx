import React, { useState } from 'react';
import { X } from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import { LanguageCode } from '../types/museum';

interface ProposalOverlayProps {
  senderName: string;
  language: LanguageCode;
  noCount: number;
  accepted: boolean;
  allowClose?: boolean;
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
        stroke="#362c2b"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M146 52 L152 18 L124 38 Z"
        fill="#ffffff"
        stroke="#362c2b"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path d="M77 46 L74 26 L92 39 Z" fill="#f7c4d0" />
      <path d="M143 46 L146 26 L128 39 Z" fill="#f7c4d0" />

      <ellipse
        cx="110"
        cy="70"
        rx="44"
        ry="36"
        fill="#ffffff"
        stroke="#362c2b"
        strokeWidth="3.2"
      />

      <ellipse cx="84" cy="76" rx="8" ry="5" fill="#f5a2b8" opacity="0.6" />
      <ellipse cx="136" cy="76" rx="8" ry="5" fill="#f5a2b8" opacity="0.6" />

      {celebrating ? (
        <>
          <path
            d="M86 67 Q93 58 100 67"
            fill="none"
            stroke="#2f2726"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M120 67 Q127 58 134 67"
            fill="none"
            stroke="#2f2726"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="93" cy="66" r="5.5" fill="#2f2726" />
          <circle cx="127" cy="66" r="5.5" fill="#2f2726" />
          <circle cx="91.5" cy="64" r="2" fill="#ffffff" />
          <circle cx="125.5" cy="64" r="2" fill="#ffffff" />
        </>
      )}

      <path
        d="M104 75 Q107 80 110 76 Q113 80 116 75"
        fill="none"
        stroke="#362c2b"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      <path
        d="M110 129 C110 129 88 115 88 101 C88 92 98 88 110 96 C122 88 132 92 132 101 C132 115 110 129 110 129 Z"
        fill="#e04f70"
        stroke="#362c2b"
        strokeWidth="2.4"
      />
      <ellipse cx="89" cy="107" rx="8" ry="6" fill="#ffffff" stroke="#362c2b" strokeWidth="2.4" />
      <ellipse cx="131" cy="107" rx="8" ry="6" fill="#ffffff" stroke="#362c2b" strokeWidth="2.4" />
    </svg>
  );
}

export const ProposalOverlay: React.FC<ProposalOverlayProps> = ({
  senderName,
  language,
  noCount,
  accepted,
  allowClose = false,
  onClickYes,
  onClickNo,
  onClose,
}) => {
  const [dodgeOffset, setDodgeOffset] = useState({ x: 0, y: 0 });
  const t = getTranslations(language);
  const showNo = !accepted && noCount < 4;
  const subtitle =
    noCount > 0 ? t.proposalNoPrompts[(noCount - 1) % t.proposalNoPrompts.length] : '';

  const yesHeight = Math.min(52 + noCount * 22, 130);
  const yesFontSize = Math.min(18 + noCount * 7, 46);
  const yesPaddingX = Math.min(46 + noCount * 36, 160);
  const noScale = Math.max(1 - noCount * 0.14, 0.56);

  const triggerDodge = () => {
    const dirX = Math.random() > 0.5 ? 1 : -1;
    const dirY = Math.random() > 0.5 ? 1 : -1;
    setDodgeOffset({
      x: dirX * (24 + Math.random() * 52),
      y: dirY * (12 + Math.random() * 26),
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.proposalQuestion}
    >
      <div className="relative w-full max-w-2xl bg-[#f5f2eb] border-[6px] border-[#1f1d1c] shadow-2xl px-6 py-10 sm:px-12 sm:py-14 text-center">
        {(allowClose || accepted) && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full border border-stone-300 bg-white/90 hover:bg-white text-stone-600 hover:text-stone-900 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <KawaiiCatHeartSvg celebrating={accepted} />

        {accepted ? (
          <div className="mt-4 space-y-3">
            <h2 className="font-serif-display text-4xl sm:text-5xl font-semibold text-stone-900">
              {t.proposalAccepted}
            </h2>
            <p className="text-base text-stone-600">{senderName}</p>
            <div className="pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-7 py-2.5 rounded-full bg-[#c83b5c] hover:bg-[#b22f4f] text-white text-sm font-medium transition-colors cursor-pointer shadow-md"
              >
                {t.returnToMuseum}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-2">
            <h2 className="font-serif-display text-4xl sm:text-5xl font-semibold text-stone-900 leading-tight">
              {t.proposalQuestion}
            </h2>

            <div className="h-7 mt-2 flex items-center justify-center">
              {subtitle && (
                <p className="text-sm sm:text-base text-stone-600 font-medium">
                  {subtitle}
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 min-h-[120px]">
              <button
                type="button"
                onClick={onClickYes}
                style={{
                  minHeight: `${yesHeight}px`,
                  paddingLeft: `${yesPaddingX}px`,
                  paddingRight: `${yesPaddingX}px`,
                  fontSize: `${yesFontSize}px`,
                }}
                className={`rounded-full bg-[#c83b5c] hover:bg-[#b53050] text-white font-semibold shadow-lg transition-all duration-200 cursor-pointer inline-flex items-center justify-center ${
                  noCount >= 4 ? 'w-full' : ''
                }`}
              >
                {t.yes}
              </button>

              {showNo && (
                <button
                  type="button"
                  onMouseEnter={triggerDodge}
                  onClick={() => {
                    triggerDodge();
                    onClickNo();
                  }}
                  style={{
                    transform: `translate3d(${dodgeOffset.x}px, ${dodgeOffset.y}px, 0) scale(${noScale})`,
                  }}
                  className="px-7 py-3 rounded-full bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 font-medium text-sm shadow-sm transition-transform duration-150 cursor-pointer"
                >
                  {t.no}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
