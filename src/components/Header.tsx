import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import { LanguageCode, ViewMode } from '../types/museum';

interface HeaderProps {
  route: '/' | '/admin';
  viewMode: ViewMode;
  museumTitle: string;
  language: LanguageCode;
  isLoggedIn: boolean;
  isEditMode: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onNavigate: (path: '/' | '/admin') => void;
  onSelectView: (mode: ViewMode) => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  route,
  viewMode,
  museumTitle,
  language,
  isLoggedIn,
  isEditMode,
  muted,
  onToggleMute,
  onNavigate,
  onSelectView,
  onSignOut,
}) => {
  const t = getTranslations(language);

  const handleNavMuseum = (e: React.MouseEvent) => {
    e.preventDefault();
    onSelectView('gallery');
    if (route !== '/') {
      onNavigate('/');
    }
  };

  const handleNavTimeline = (e: React.MouseEvent) => {
    e.preventDefault();
    onSelectView('timeline');
    if (route !== '/') {
      onNavigate('/');
    }
  };

  const handleNavAdmin = (e: React.MouseEvent) => {
    e.preventDefault();
    onNavigate('/admin');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#161517]/94 text-[#FAF6EF]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 h-13 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Wordmark */}
        <a
          href="/"
          onClick={handleNavMuseum}
          className="font-serif-display text-xl sm:text-2xl font-semibold tracking-wide text-[#FAF6EF] whitespace-nowrap shrink-0 truncate max-w-[180px] sm:max-w-[260px]"
        >
          {museumTitle || 'Our Museum'}
        </a>

        {/* Zone 2: Clean Text Nav (shown only in #edit mode or /admin so viewer mode remains clean) */}
        {(isEditMode || route === '/admin') && (
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-4 sm:gap-7 text-xs sm:text-sm font-medium text-[#BDB4A7]"
          >
            <a
              href="/"
              onClick={handleNavMuseum}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors duration-150 border-b ${
                route === '/' && viewMode === 'gallery'
                  ? 'text-white border-[#c83b5c]'
                  : 'border-transparent hover:text-white'
              }`}
            >
              {t.navMuseum}
            </a>
            <a
              href="/#timeline"
              onClick={handleNavTimeline}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors duration-150 border-b ${
                route === '/' && viewMode === 'timeline'
                  ? 'text-white border-[#c83b5c]'
                  : 'border-transparent hover:text-white'
              }`}
            >
              {t.navTimeline}
            </a>
            <a
              href="/admin"
              onClick={handleNavAdmin}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors duration-150 border-b ${
                route === '/admin'
                  ? 'text-white border-[#c83b5c]'
                  : 'border-transparent hover:text-white'
              }`}
            >
              {t.navAdmin}
            </a>
          </nav>
        )}

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          {route === '/admin' && isLoggedIn ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-1.5 rounded-full bg-[#c83b5c] hover:bg-[#b12e4e] text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {t.signOut}
            </button>
          ) : route === '/admin' ? (
            <button
              type="button"
              onClick={() => {
                onSelectView('gallery');
                onNavigate('/');
              }}
              className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF6EF] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {t.viewMuseum}
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? t.muted : t.music}
              className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF6EF] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{muted ? t.muted : t.music}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
