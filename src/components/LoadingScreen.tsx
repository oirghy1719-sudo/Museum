import React from 'react';
import { Heart } from 'lucide-react';
import { Translations } from '../i18n/translations';

interface LoadingScreenProps {
  senderName: string;
  recipientName: string;
  museumTitle: string;
  progress: number;
  t: Translations;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  senderName,
  recipientName,
  museumTitle,
  progress,
  t,
}) => {
  const pct = Math.min(100, Math.max(8, Math.round(progress * 100)));

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#f6f1e8] text-stone-900 px-6 transition-opacity duration-500">
      <div className="max-w-sm w-full text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-full bg-[#fcebef] border border-[#f2c4cf] flex items-center justify-center text-[#c83b5c] animate-float-slow">
          <Heart className="w-6 h-6 fill-[#c83b5c]" />
        </div>

        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#a0845c]">
            {senderName} &amp; {recipientName}
          </p>
          <h1 className="mt-1 font-serif-display text-4xl font-semibold text-stone-900">
            {museumTitle}
          </h1>
          <p className="mt-2 text-xs text-stone-500">{t.loadingSubtitle}</p>
        </div>

        <div className="space-y-2">
          <div className="w-full h-2 rounded-full bg-[#e8dfd1] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#c83b5c] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-xs font-medium text-stone-500 tabular-nums">
            {t.loadingTitle} · {pct}%
          </p>
        </div>
      </div>
    </div>
  );
};
