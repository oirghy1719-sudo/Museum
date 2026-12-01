import React, { useEffect, useState } from 'react';
import {
  Check,
  Flower2,
  HeartPulse,
  Loader2,
  Paintbrush,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import {
  AvatarOutfit,
  DecorItemType,
  extractYouTubeVideoId,
  LanguageCode,
  MuseumCustomization,
  RoomId,
  RoomTheme,
} from '../types/museum';

interface CustomizePanelProps {
  open: boolean;
  customization: MuseumCustomization;
  selectedDecorId: string | null;
  isLoggedIn: boolean;
  muted: boolean;
  musicPaused: boolean;
  savingToSupabase: boolean;
  saveFeedback: string | null;
  onClose: () => void;
  onChange: (updater: (prev: MuseumCustomization) => MuseumCustomization) => void;
  onToggleMute: () => void;
  onTogglePauseMusic: () => void;
  onAddDecor: (type: DecorItemType) => void;
  onSelectDecor: (id: string | null) => void;
  onRotateDecor: (id: string, deltaRad: number) => void;
  onDeleteDecor: (id: string) => void;
  onReplayIntro: () => void;
  onSaveToSupabase: () => void;
}

type CustomizeTab = 'general' | 'decorate' | 'outfits';

const DECOR_TYPES: DecorItemType[] = [
  'marigold_garland',
  'alpona_rug',
  'brass_lamp',
  'diya_set',
  'flower_swing',
  'rickshaw_prop',
];

const ROOM_IDS: RoomId[] = ['foyer', 'gallery', 'sanctuary'];
const OUTFITS: AvatarOutfit[] = ['default', 'bengali', 'modern'];

export const CustomizePanel: React.FC<CustomizePanelProps> = ({
  open,
  customization,
  selectedDecorId,
  isLoggedIn,
  muted,
  musicPaused,
  savingToSupabase,
  saveFeedback,
  onClose,
  onChange,
  onToggleMute,
  onTogglePauseMusic,
  onAddDecor,
  onSelectDecor,
  onRotateDecor,
  onDeleteDecor,
  onReplayIntro,
  onSaveToSupabase,
}) => {
  const [activeTab, setActiveTab] = useState<CustomizeTab>('general');
  const [selectedRoom, setSelectedRoom] = useState<RoomId>('foyer');
  const [canEditSong, setCanEditSong] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.hash.includes('#edit')
  );
  const [ytInput, setYtInput] = useState<string>(
    () => `https://youtu.be/${customization.youtubeVideoId}`
  );
  const [ytError, setYtError] = useState<string | null>(null);
  const t = getTranslations(customization.language);

  useEffect(() => {
    const checkHash = () => {
      setCanEditSong(window.location.hash.includes('#edit'));
    };
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  useEffect(() => {
    if (open) {
      setYtInput(`https://youtu.be/${customization.youtubeVideoId}`);
      setYtError(null);
      setCanEditSong(window.location.hash.includes('#edit'));
    }
  }, [open, customization.youtubeVideoId]);

  if (!open) return null;

  const handleApplyYoutubeLink = () => {
    const extracted = extractYouTubeVideoId(ytInput);
    if (!extracted) {
      setYtError(t.youtubeInvalid);
      return;
    }
    setYtError(null);
    onChange((prev) => ({ ...prev, youtubeVideoId: extracted }));
  };

  const setLanguage = (lang: LanguageCode) => {
    onChange((prev) => ({ ...prev, language: lang }));
  };

  const setRoomTheme = (room: RoomId, theme: RoomTheme) => {
    onChange((prev) => ({
      ...prev,
      roomThemes: { ...prev.roomThemes, [room]: theme },
    }));
  };

  const applyThemeToAll = (theme: RoomTheme) => {
    onChange((prev) => ({
      ...prev,
      roomThemes: { foyer: theme, gallery: theme, sanctuary: theme },
    }));
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.customizeTitle}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[84vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#fbf8f3] text-[#181617] border border-[#DFD7C8] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E6DFD3] flex items-center justify-between gap-3 bg-[#f6f1e8]">
          <h2 className="font-serif-display text-2xl font-semibold text-[#181617]">
            {t.customizeTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 rounded-full bg-white border border-[#D8CFC0] hover:bg-[#EFEAE1] text-[#4A433C] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-[#EAE2D6] flex items-center gap-2 bg-[#fbf8f3]">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'general'
                ? 'bg-[#181718] text-white'
                : 'bg-[#EFEAE1] text-[#4A433C] hover:bg-[#E5DEC9]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{t.tabGeneral}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('decorate')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'decorate'
                ? 'bg-[#181718] text-white'
                : 'bg-[#EFEAE1] text-[#4A433C] hover:bg-[#E5DEC9]'
            }`}
          >
            <Paintbrush className="w-3.5 h-3.5" />
            <span>{t.tabDecorate}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('outfits')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'outfits'
                ? 'bg-[#181718] text-white'
                : 'bg-[#EFEAE1] text-[#4A433C] hover:bg-[#E5DEC9]'
            }`}
          >
            <Shirt className="w-3.5 h-3.5" />
            <span>{t.tabOutfits}</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeTab === 'general' && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="cust-museum-title"
                  className="block text-xs font-semibold text-[#4A433C] mb-1.5"
                >
                  {t.museumTitleLabel}
                </label>
                <input
                  id="cust-museum-title"
                  type="text"
                  value={customization.museumTitle}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, museumTitle: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-[#D8CFC0] bg-white text-sm text-[#181617] focus:outline-none focus:border-[#c83b5c]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="cust-your-name"
                    className="block text-xs font-semibold text-[#4A433C] mb-1.5"
                  >
                    {t.yourNameLabel}
                  </label>
                  <input
                    id="cust-your-name"
                    type="text"
                    value={customization.yourName}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, yourName: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-[#D8CFC0] bg-white text-sm text-[#181617] focus:outline-none focus:border-[#c83b5c]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cust-partner-name"
                    className="block text-xs font-semibold text-[#4A433C] mb-1.5"
                  >
                    {t.partnerNameLabel}
                  </label>
                  <input
                    id="cust-partner-name"
                    type="text"
                    value={customization.partnerName}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, partnerName: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-[#D8CFC0] bg-white text-sm text-[#181617] focus:outline-none focus:border-[#c83b5c]"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#4A433C] mb-1.5">
                  {t.languageLabel}
                </p>
                <div className="inline-flex rounded-lg bg-[#EFEAE1] p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`px-4 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                      customization.language === 'en'
                        ? 'bg-white text-[#181617] shadow-xs'
                        : 'text-[#5B534B] hover:text-[#181617]'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('bn')}
                    className={`px-4 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                      customization.language === 'bn'
                        ? 'bg-white text-[#181617] shadow-xs'
                        : 'text-[#5B534B] hover:text-[#181617]'
                    }`}
                  >
                    বাংলা
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#4A433C] mb-1.5">
                  {t.effectsSoundLabel}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      effectsMuted: !prev.effectsMuted,
                    }))
                  }
                  className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                    customization.effectsMuted
                      ? 'border-[#DFD7C8] bg-white text-[#6E655B]'
                      : 'border-[#c83b5c] bg-[#fdf2f4] text-[#c83b5c]'
                  }`}
                >
                  <HeartPulse className="w-3.5 h-3.5" />
                  <span>
                    {customization.effectsMuted ? t.effectsMuted : t.effectsActive}
                  </span>
                </button>
              </div>

              {/* Music Section (Mute, Pause/Resume, Volume Slider, and #edit-only YouTube Link field) */}
              <div className="pt-3 border-t border-[#EAE2D6] space-y-3">
                <p className="text-xs font-semibold text-[#4A433C]">
                  {t.musicSectionLabel}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      muted
                        ? 'border-[#DFD7C8] bg-white text-[#6E655B]'
                        : 'border-[#c83b5c] bg-[#fdf2f4] text-[#c83b5c]'
                    }`}
                  >
                    {muted ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    <span>{muted ? t.muted : t.music}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onTogglePauseMusic}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#DFD7C8] bg-white hover:bg-[#f7f3eb] text-xs font-semibold text-[#181617] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {musicPaused ? (
                      <Play className="w-3.5 h-3.5 text-[#c83b5c]" />
                    ) : (
                      <Pause className="w-3.5 h-3.5 text-[#c83b5c]" />
                    )}
                    <span>{musicPaused ? t.resumeMusic : t.pauseMusic}</span>
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs text-[#5B534B] mb-1">
                    <span>{t.musicVolumeLabel}</span>
                    <span className="tabular-nums font-semibold text-[#181617]">
                      {customization.musicVolume}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={customization.musicVolume}
                    aria-label={t.musicVolumeLabel}
                    onChange={(e) => {
                      const nextVol = Number(e.target.value);
                      onChange((prev) => ({ ...prev, musicVolume: nextVol }));
                    }}
                    className="w-full accent-[#c83b5c] cursor-pointer"
                  />
                </div>

                {canEditSong && (
                  <div className="space-y-1.5 pt-1">
                    <label
                      htmlFor="cust-youtube-link"
                      className="block text-xs font-semibold text-[#4A433C]"
                    >
                      {t.youtubeLinkLabel}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="cust-youtube-link"
                        type="text"
                        value={ytInput}
                        placeholder={t.youtubeLinkPlaceholder}
                        onChange={(e) => setYtInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyYoutubeLink();
                          }
                        }}
                        className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-[#D8CFC0] bg-white text-xs text-[#181617] focus:outline-none focus:border-[#c83b5c]"
                      />
                      <button
                        type="button"
                        onClick={handleApplyYoutubeLink}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#181718] hover:bg-[#2d2b2d] text-white text-xs font-semibold cursor-pointer transition-colors shrink-0"
                      >
                        {t.youtubeApply}
                      </button>
                    </div>
                    {ytError && (
                      <p className="text-[11px] text-rose-700 font-medium">{ytError}</p>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-[#EAE2D6] flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReplayIntro();
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-full bg-[#181718] hover:bg-[#2d2b2d] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{t.replayIntro}</span>
                </button>

                {isLoggedIn && (
                  <button
                    type="button"
                    disabled={savingToSupabase}
                    onClick={onSaveToSupabase}
                    className="min-h-[42px] px-4 py-2 rounded-full bg-[#c83b5c] hover:bg-[#b12e4e] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    {savingToSupabase ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>{savingToSupabase ? t.saving : t.saveToSupabase}</span>
                  </button>
                )}
              </div>

              {saveFeedback && (
                <p className="text-xs font-medium text-[#2f5d38]">{saveFeedback}</p>
              )}
            </div>
          )}

          {activeTab === 'decorate' && (
            <div className="space-y-5">
              {/* Per-room Theme Selector */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#4A433C]">
                    {t.roomThemeLabel}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      applyThemeToAll(customization.roomThemes[selectedRoom])
                    }
                    className="text-[11px] font-semibold text-[#c83b5c] hover:underline cursor-pointer"
                  >
                    {t.applyAllRooms}
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ROOM_IDS.map((rid) => (
                    <button
                      key={rid}
                      type="button"
                      onClick={() => setSelectedRoom(rid)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        selectedRoom === rid
                          ? 'bg-[#181718] text-white'
                          : 'bg-[#EFEAE1] text-[#4A433C] hover:bg-[#E4DCCE]'
                      }`}
                    >
                      {t.rooms[rid]}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {(['classic', 'bengali'] as RoomTheme[]).map((theme) => {
                    const active = customization.roomThemes[selectedRoom] === theme;
                    return (
                      <button
                        key={theme}
                        type="button"
                        onClick={() => setRoomTheme(selectedRoom, theme)}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                          active
                            ? 'border-[#c83b5c] bg-[#fdf2f4] text-[#181617]'
                            : 'border-[#DFD7C8] bg-white hover:bg-[#f7f3eb] text-[#4A433C]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold">{t.themes[theme]}</span>
                          {active && <Check className="w-3.5 h-3.5 text-[#c83b5c]" />}
                        </div>
                        <div className="mt-2 flex items-center gap-1.5">
                          {theme === 'bengali' ? (
                            <>
                              <span className="w-3.5 h-3.5 rounded-full bg-[#a81c26] border border-black/10" />
                              <span className="w-3.5 h-3.5 rounded-full bg-[#fbf5ea] border border-black/10" />
                              <span className="w-3.5 h-3.5 rounded-full bg-[#d4a64a] border border-black/10" />
                            </>
                          ) : (
                            <>
                              <span className="w-3.5 h-3.5 rounded-full bg-[#faf6ef] border border-black/10" />
                              <span className="w-3.5 h-3.5 rounded-full bg-[#f5e4e8] border border-black/10" />
                              <span className="w-3.5 h-3.5 rounded-full bg-[#c9aa6e] border border-black/10" />
                            </>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Per-room Star Ceiling Toggle */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(customization.starCeilings?.[selectedRoom])}
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      starCeilings: {
                        ...prev.starCeilings,
                        [selectedRoom]: !prev.starCeilings?.[selectedRoom],
                      },
                    }))
                  }
                  className={`w-full mt-2 p-3 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    customization.starCeilings?.[selectedRoom]
                      ? 'border-[#334173] bg-[#161c36] text-[#fbf8f3]'
                      : 'border-[#DFD7C8] bg-white hover:bg-[#f7f3eb] text-[#181617]'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Sparkles
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        customization.starCeilings?.[selectedRoom]
                          ? 'text-[#f6d57a]'
                          : 'text-[#9b8558]'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">{t.starCeilingLabel}</p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          customization.starCeilings?.[selectedRoom]
                            ? 'text-[#c9d2f0]'
                            : 'text-[#6E655B]'
                        }`}
                      >
                        {t.starCeilingDesc}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                      customization.starCeilings?.[selectedRoom]
                        ? 'bg-[#f6d57a] justify-end'
                        : 'bg-[#d8cfc0] justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-[#181617] shadow-xs" />
                  </span>
                </button>
              </div>

              {/* Add Bengali Decoration Items */}
              <div className="space-y-2 pt-2 border-t border-[#EAE2D6]">
                <p className="text-xs font-semibold text-[#4A433C]">{t.addDecorLabel}</p>
                <div className="grid grid-cols-2 gap-2">
                  {DECOR_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => onAddDecor(type)}
                      className="min-h-[42px] px-3 py-2 rounded-xl border border-[#DFD7C8] bg-white hover:bg-[#fdf2f4] hover:border-[#e6b3be] text-left text-xs font-medium text-[#181617] flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Flower2 className="w-3.5 h-3.5 text-[#c83b5c] shrink-0" />
                      <span className="truncate">{t.decorNames[type]}</span>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#7B7267]">{t.dragItemHint}</p>
              </div>

              {/* Placed Items List */}
              <div className="space-y-2 pt-2 border-t border-[#EAE2D6]">
                <p className="text-xs font-semibold text-[#4A433C]">
                  {t.placedDecorLabel} ({customization.decorItems.length})
                </p>

                {customization.decorItems.length === 0 ? (
                  <p className="text-xs text-[#7B7267] py-2">{t.noDecorPlaced}</p>
                ) : (
                  <ul className="space-y-2">
                    {customization.decorItems.map((item) => {
                      const isSel = selectedDecorId === item.id;
                      return (
                        <li
                          key={item.id}
                          onClick={() => onSelectDecor(item.id)}
                          className={`px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            isSel
                              ? 'border-[#c83b5c] bg-[#fdf2f4]'
                              : 'border-[#E5DEC9] bg-white hover:bg-[#f7f3eb]'
                          }`}
                        >
                          <span className="text-xs font-medium text-[#181617] truncate">
                            {t.decorNames[item.type]}
                          </span>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={t.rotateLeft}
                              onClick={(e) => {
                                e.stopPropagation();
                                onRotateDecor(item.id, -Math.PI / 6);
                              }}
                              className="w-8 h-8 rounded-lg border border-[#DFD7C8] bg-white hover:bg-[#EFEAE1] flex items-center justify-center cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={t.rotateRight}
                              onClick={(e) => {
                                e.stopPropagation();
                                onRotateDecor(item.id, Math.PI / 6);
                              }}
                              className="w-8 h-8 rounded-lg border border-[#DFD7C8] bg-white hover:bg-[#EFEAE1] flex items-center justify-center cursor-pointer"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={t.removeItem}
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteDecor(item.id);
                              }}
                              className="w-8 h-8 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}

          {activeTab === 'outfits' && (
            <div className="space-y-5">
              {/* Left Partner Outfit */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#4A433C]">
                  {t.outfitsLabel(customization.yourName || 'Partner 1')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {OUTFITS.map((outfit) => {
                    const active = customization.leftOutfit === outfit;
                    return (
                      <button
                        key={outfit}
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({ ...prev, leftOutfit: outfit }))
                        }
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                          active
                            ? 'border-[#c83b5c] bg-[#fdf2f4] text-[#c83b5c]'
                            : 'border-[#DFD7C8] bg-white text-[#4A433C] hover:bg-[#f7f3eb]'
                        }`}
                      >
                        {t.outfits[outfit]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Partner Outfit */}
              <div className="space-y-2 pt-2 border-t border-[#EAE2D6]">
                <p className="text-xs font-semibold text-[#4A433C]">
                  {t.outfitsLabel(customization.partnerName || 'Partner 2')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {OUTFITS.map((outfit) => {
                    const active = customization.rightOutfit === outfit;
                    return (
                      <button
                        key={outfit}
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({ ...prev, rightOutfit: outfit }))
                        }
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                          active
                            ? 'border-[#c83b5c] bg-[#fdf2f4] text-[#c83b5c]'
                            : 'border-[#DFD7C8] bg-white text-[#4A433C] hover:bg-[#f7f3eb]'
                        }`}
                      >
                        {t.outfits[outfit]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
