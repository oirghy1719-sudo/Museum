import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Globe,
  Heart,
  Map as MapIcon,
  Moon,
  Music,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Share2,
  SkipForward,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { extractYouTubeId, romanticAudio } from './audio/romanticAudio';
import { CustomizeModal } from './components/CustomizeModal';
import { FloorPlanMapModal } from './components/FloorPlanMapModal';
import { LoadingScreen } from './components/LoadingScreen';
import { LoveLetterModal } from './components/LoveLetterModal';
import { MemoryJarModal } from './components/MemoryJarModal';
import { MemoryLightbox } from './components/MemoryLightbox';
import { MuseumViewport, TourTargetRequest } from './components/MuseumViewport';
import { ProposalOverlay } from './components/ProposalOverlay';
import { VirtualJoystick } from './components/VirtualJoystick';
import { getT } from './i18n/translations';
import { RoomRegionInfo } from './three/museumBuilder';
import {
  encodeGiftHash,
  ExperienceStage,
  loadInitialConfig,
  MemoryExhibit,
  MuseumConfig,
  saveLocalConfig,
} from './types/museum';

export default function App() {
  const [config, setConfig] = useState<MuseumConfig>(() => loadInitialConfig());
  const [stage, setStage] = useState<ExperienceStage>('entrance');
  const [loadProgress, setLoadProgress] = useState(0.15);
  const [loadingDone, setLoadingDone] = useState(false);

  const [rooms, setRooms] = useState<RoomRegionInfo[]>([]);
  const [currentRoomId, setCurrentRoomId] = useState<string>('hallway');
  const [decorateMode, setDecorateMode] = useState(false);

  const [lightboxState, setLightboxState] = useState<{
    list: MemoryExhibit[];
    index: number;
  } | null>(null);

  const [noCount, setNoCount] = useState(0);
  const [accepted, setAccepted] = useState(false);

  // Audio / Music player state
  const [activeTrackId, setActiveTrackId] = useState<string>(
    () => config.albums[0]?.songId || config.tracks[0]?.id || 'track-doowop'
  );
  const [musicPaused, setMusicPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [musicStarted, setMusicStarted] = useState(false);

  // Modals & HUD state
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [jarOpen, setJarOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const [tourRequest, setTourRequest] = useState<TourTargetRequest | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const joystickVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const t = useMemo(() => getT(config.language), [config.language]);

  const activeTrack = useMemo(
    () => config.tracks.find((tr) => tr.id === activeTrackId) || config.tracks[0],
    [config.tracks, activeTrackId]
  );

  const youtubeVideoId = useMemo(() => {
    if (!activeTrack || activeTrack.source !== 'youtube' || !activeTrack.url) return null;
    return extractYouTubeId(activeTrack.url);
  }, [activeTrack]);

  // Dismiss loading screen smoothly once assets are ready (with safe fallback)
  useEffect(() => {
    if (loadProgress >= 1) {
      const id = window.setTimeout(() => setLoadingDone(true), 280);
      return () => clearTimeout(id);
    }
  }, [loadProgress]);

  useEffect(() => {
    const fallbackId = window.setTimeout(() => setLoadingDone(true), 2400);
    return () => clearTimeout(fallbackId);
  }, []);

  // Keyboard shortcut 'H' to toggle tour HUD
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      if (e.key.toLowerCase() === 'h' && stage === 'tour') {
        setHudCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage]);

  // Soften music automatically during proposal moment
  useEffect(() => {
    romanticAudio.setProposalSoftness(stage === 'proposing' || stage === 'proposal_modal');
  }, [stage]);

  // Dispose audio engine on unmount
  useEffect(() => {
    return () => {
      romanticAudio.dispose();
    };
  }, []);

  const playTrackById = useCallback(
    (trackId: string, forceStart = false) => {
      const found = config.tracks.find((tr) => tr.id === trackId) || config.tracks[0];
      if (!found) return;
      setActiveTrackId(found.id);
      if (musicStarted || forceStart) {
        romanticAudio.startTrack(found);
      }
    },
    [config.tracks, musicStarted]
  );

  const handleEnterMuseum = () => {
    setMusicStarted(true);
    setMusicPaused(false);
    romanticAudio.setVolume(volume);
    romanticAudio.setMuted(muted);
    romanticAudio.setPaused(false);
    const initialTrack =
      config.tracks.find((tr) => tr.id === activeTrackId) || config.tracks[0];
    if (initialTrack) {
      romanticAudio.startTrack(initialTrack);
    }
    romanticAudio.playDoorChime();
    setStage('tour');
  };

  const handleTogglePlayPause = () => {
    if (!musicStarted) {
      setMusicStarted(true);
      setMusicPaused(false);
      romanticAudio.setPaused(false);
      if (activeTrack) romanticAudio.startTrack(activeTrack);
      return;
    }
    const nextPaused = !musicPaused;
    setMusicPaused(nextPaused);
    romanticAudio.setPaused(nextPaused);
  };

  const handleNextTrack = () => {
    if (config.tracks.length === 0) return;
    const idx = config.tracks.findIndex((tr) => tr.id === activeTrackId);
    const nextTrack = config.tracks[(idx + 1) % config.tracks.length];
    if (!nextTrack) return;
    setMusicStarted(true);
    setMusicPaused(false);
    romanticAudio.setPaused(false);
    setActiveTrackId(nextTrack.id);
    romanticAudio.startTrack(nextTrack);
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    romanticAudio.setMuted(next);
    if (!next && !musicStarted && activeTrack) {
      setMusicStarted(true);
      romanticAudio.startTrack(activeTrack);
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    romanticAudio.setVolume(nextVol);
    if (nextVol > 0 && muted) {
      setMuted(false);
      romanticAudio.setMuted(false);
    }
  };

  const handleRoomChange = useCallback(
    (roomId: string) => {
      setCurrentRoomId(roomId);
      const roomInfo = rooms.find((r) => r.id === roomId);
      if (roomInfo?.songId && roomInfo.songId !== activeTrackId && musicStarted) {
        playTrackById(roomInfo.songId);
      }
    },
    [rooms, activeTrackId, musicStarted, playTrackById]
  );

  const handleTeleportRoom = (roomId: string) => {
    setMapOpen(false);
    setStage('tour');
    setCurrentRoomId(roomId);
    setTourRequest({ type: 'teleport', roomId, nonce: Date.now() });
    const roomInfo = rooms.find((r) => r.id === roomId);
    if (roomInfo?.songId && musicStarted) {
      playTrackById(roomInfo.songId);
    }
  };

  const handleNextRoom = () => {
    if (rooms.length === 0) {
      handleGoToProposal();
      return;
    }
    const currIdx = rooms.findIndex((r) => r.id === currentRoomId);
    const nextIdx = currIdx + 1;
    if (nextIdx < rooms.length) {
      handleTeleportRoom(rooms[nextIdx].id);
    } else {
      handleGoToProposal();
    }
  };

  const handleGoToProposal = () => {
    setMapOpen(false);
    setDecorateMode(false);
    setTourRequest({ type: 'proposal', nonce: Date.now() });
    setStage('proposing');
  };

  const handleReachProposalZone = useCallback(() => {
    setStage((curr) => (curr === 'tour' ? 'proposing' : curr));
  }, []);

  const handleOpenProposalModal = useCallback(() => {
    setStage((curr) => {
      if (curr === 'tour' || curr === 'proposing' || curr === 'accepted') {
        return 'proposal_modal';
      }
      return curr;
    });
  }, []);

  const handleSelectMemory = useCallback(
    (memory: MemoryExhibit, flatList: MemoryExhibit[]) => {
      const idx = flatList.findIndex((m) => m.id === memory.id);
      setLightboxState({
        list: flatList,
        index: idx >= 0 ? idx : 0,
      });
    },
    []
  );

  const handleProposalYes = () => {
    setAccepted(true);
    setMusicStarted(true);
    setMusicPaused(false);
    romanticAudio.setPaused(false);
    romanticAudio.setProposalSoftness(false);
    const yesTrack =
      config.tracks.find((tr) => tr.id === config.yesSongId) || activeTrack;
    if (yesTrack) {
      setActiveTrackId(yesTrack.id);
      romanticAudio.startTrack(yesTrack);
    }
    romanticAudio.playCelebrationChord();
  };

  const handleProposalNo = () => {
    setNoCount((c) => c + 1);
    romanticAudio.playSoftBoop();
  };

  const handleCloseProposalModal = () => {
    if (accepted) {
      setStage('kiss_prompt');
    } else {
      setStage('proposing');
    }
  };

  const handleAcceptKiss = () => {
    romanticAudio.playKissSparkle();
    setStage('kissing');
  };

  const handleDeclineKiss = () => {
    setStage('accepted');
  };

  const handleReplay = () => {
    setAccepted(false);
    setNoCount(0);
    setLightboxState(null);
    setDecorateMode(false);
    setCurrentRoomId('hallway');
    setTourRequest({ type: 'reset', nonce: Date.now() });
    setStage('tour');
    const firstTrack = config.tracks.find((tr) => tr.id === config.albums[0]?.songId);
    if (firstTrack && musicStarted) {
      playTrackById(firstTrack.id);
    }
  };

  const handleShareQuick = async () => {
    const hash = encodeGiftHash(config);
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2200);
    } catch {
      window.location.hash = hash;
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2200);
    }
  };

  const handleApplyConfig = (next: MuseumConfig) => {
    setConfig(next);
    saveLocalConfig(next);
  };

  const handleMoveDecorItem = useCallback((id: string, x: number, z: number) => {
    setConfig((prev) => {
      const updated: MuseumConfig = {
        ...prev,
        decorItems: prev.decorItems.map((d) => (d.id === id ? { ...d, x, z } : d)),
      };
      saveLocalConfig(updated);
      return updated;
    });
  }, []);

  const toggleLanguage = () => {
    const nextLang = config.language === 'en' ? 'bn' : 'en';
    const next = { ...config, language: nextLang } as MuseumConfig;
    setConfig(next);
    saveLocalConfig(next);
  };

  const toggleTimeOfDay = () => {
    const nextTime = config.timeOfDay === 'day' ? 'night' : 'day';
    const next: MuseumConfig = { ...config, timeOfDay: nextTime };
    setConfig(next);
    saveLocalConfig(next);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#eae5dc] select-none">
      {/* Loading Screen */}
      {!loadingDone && !webglError && (
        <LoadingScreen
          senderName={config.senderName}
          recipientName={config.recipientName}
          museumTitle={config.museumTitle}
          progress={loadProgress}
          t={t}
        />
      )}

      {/* 3D Museum Viewport */}
      {webglError ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#f4efe7]">
          <h1 className="font-serif-display text-4xl font-semibold text-stone-900">
            {config.museumTitle}
          </h1>
          <p className="mt-3 max-w-md text-sm text-stone-600">{webglError}</p>
        </div>
      ) : (
        <MuseumViewport
          config={config}
          stage={stage}
          noCount={noCount}
          accepted={accepted}
          decorateMode={decorateMode}
          joystickVecRef={joystickVecRef}
          tourRequest={tourRequest}
          onLoadProgress={setLoadProgress}
          onRoomsReady={setRooms}
          onRoomChange={handleRoomChange}
          onSelectMemory={handleSelectMemory}
          onOpenLoveLetter={() => setLetterOpen(true)}
          onOpenMemoryJar={() => setJarOpen(true)}
          onReachProposalZone={handleReachProposalZone}
          onOpenProposalModal={handleOpenProposalModal}
          onMoveDecorItem={handleMoveDecorItem}
          onWebglError={setWebglError}
        />
      )}

      {/* Top Navigation & Controls Bar (no backdrop-blur over WebGL) */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 px-3 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-1.5 rounded-lg bg-[#161517]/88 text-white shadow-sm border border-white/10">
          <span className="font-serif-display text-base sm:text-lg font-semibold tracking-wide whitespace-nowrap">
            {config.museumTitle}
          </span>
          <span className="text-stone-400 text-xs hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-stone-300 hidden sm:inline whitespace-nowrap">
            {config.senderName} &amp; {config.recipientName}
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Language Toggle EN / বাংলা */}
          <button
            type="button"
            onClick={toggleLanguage}
            className="h-9 px-2.5 sm:px-3 rounded-lg bg-[#161517]/88 text-white hover:bg-[#161517] border border-white/10 text-xs font-medium inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{config.language === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>

          {/* Day / Night Toggle */}
          <button
            type="button"
            onClick={toggleTimeOfDay}
            aria-label={config.timeOfDay === 'day' ? t.nightMode : t.dayMode}
            className="h-9 px-2.5 sm:px-3 rounded-lg bg-[#161517]/88 text-white hover:bg-[#161517] border border-white/10 text-xs font-medium inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            {config.timeOfDay === 'day' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden md:inline">{t.dayMode}</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-indigo-300" />
                <span className="hidden md:inline">{t.nightMode}</span>
              </>
            )}
          </button>

          {/* Floor Plan Map Button */}
          {stage !== 'entrance' && (
            <button
              type="button"
              onClick={() => setMapOpen(true)}
              className="h-9 px-2.5 sm:px-3 rounded-lg bg-[#161517]/88 text-white hover:bg-[#161517] border border-white/10 text-xs font-medium inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>{t.map}</span>
            </button>
          )}

          {/* Floor Drag Decorate Toggle */}
          {stage === 'tour' && (
            <button
              type="button"
              onClick={() => setDecorateMode((v) => !v)}
              className={`h-9 px-2.5 sm:px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap ${
                decorateMode
                  ? 'bg-[#c83b5c] border-[#c83b5c] text-white'
                  : 'bg-[#161517]/88 border-white/10 text-white hover:bg-[#161517]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {decorateMode ? t.doneDecorating : t.decorateMode}
              </span>
            </button>
          )}

          {/* Customize Studio Button */}
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="h-9 px-3 sm:px-3.5 rounded-lg bg-white text-stone-900 hover:bg-stone-100 border border-stone-200 text-xs font-medium inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{t.customize}</span>
          </button>
        </div>
      </div>

      {/* Discreet YouTube Player when a YouTube track is active */}
      {youtubeVideoId && musicStarted && !musicPaused && !muted && (
        <div className="fixed top-14 right-4 z-10 w-44 h-24 rounded-lg overflow-hidden shadow-lg border border-white/20 bg-black">
          <iframe
            title={activeTrack?.title || 'YouTube Track'}
            src={`https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1&loop=1&playlist=${youtubeVideoId}`}
            allow="autoplay; encrypted-media"
            className="w-full h-full border-0"
          />
        </div>
      )}

      {/* Stage 0: Entrance Overlay */}
      {stage === 'entrance' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-8 z-20 flex justify-center px-4">
          <div className="pointer-events-auto max-w-md w-full rounded-xl bg-[#fbf8f3] border border-[#d9cbb5] shadow-xl px-6 py-5 text-center">
            <p className="text-xs font-medium text-stone-500 tracking-wide">
              {t.curatedFor} {config.recipientName} · {t.madeBy} {config.senderName}
            </p>
            <h1 className="mt-1 font-serif-display text-3xl font-semibold text-stone-900">
              {config.museumTitle}
            </h1>
            <p className="mt-1.5 text-xs text-stone-600">{t.enterSubtitle}</p>
            <button
              type="button"
              onClick={handleEnterMuseum}
              className="mt-4 w-full sm:w-auto px-7 py-2.5 rounded-full bg-[#c83b5c] hover:bg-[#b12e4e] text-white text-sm font-medium shadow-md transition-colors cursor-pointer"
            >
              {t.enterMuseum}
            </button>
          </div>
        </div>
      )}

      {/* Stage 1: Virtual Joystick (Bottom-Left) + Collapsible Bottom Tour & Music Dock */}
      {stage === 'tour' && (
        <>
          <VirtualJoystick
            onChange={(vec) => {
              joystickVecRef.current = vec;
            }}
          />

          <div
            className={`fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(92vw,680px)] transition-transform duration-300 ${
              hudCollapsed ? 'translate-y-[calc(100%-30px)]' : 'translate-y-0'
            }`}
          >
            <div className="flex justify-center mb-1">
              <button
                type="button"
                onClick={() => setHudCollapsed((v) => !v)}
                className="px-3 py-1 rounded-md bg-[#161517]/90 text-stone-200 hover:text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer shadow-sm"
              >
                {hudCollapsed ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    {t.showControls}
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    {t.hideControls}
                  </>
                )}
              </button>
            </div>

            <div className="rounded-xl bg-[#161517]/92 border border-white/10 text-white px-3.5 py-2.5 shadow-xl space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Music Player Controls */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={handleTogglePlayPause}
                    aria-label={musicPaused || !musicStarted ? 'Play' : 'Pause'}
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    {musicPaused || !musicStarted ? (
                      <Play className="w-3.5 h-3.5" />
                    ) : (
                      <Pause className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleNextTrack}
                    aria-label="Next Song"
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={muted ? 'Unmute' : 'Mute'}
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    {muted ? (
                      <VolumeX className="w-3.5 h-3.5 text-rose-300" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    aria-label="Volume"
                    className="w-16 hidden sm:block accent-[#c83b5c] cursor-pointer"
                  />
                  <div className="hidden md:flex items-center gap-1.5 pl-1 min-w-0 max-w-[175px]">
                    <Music className="w-3 h-3 text-rose-300 shrink-0" />
                    <span className="text-[11px] text-stone-200 truncate">
                      {activeTrack?.title || 'Music'}
                    </span>
                  </div>
                </div>

                {/* Room Navigation + Propose */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleNextRoom}
                    className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>{t.nextRoom}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleGoToProposal}
                    className="px-3.5 py-1.5 rounded-lg bg-[#c83b5c] hover:bg-[#b22f4f] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>{t.propose}</span>
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-stone-400 text-center sm:text-left truncate">
                {decorateMode ? t.dragItemHint : t.walkHint}
              </p>
            </div>
          </div>
        </>
      )}

      {/* Stage 2: Kneeling Proposal Prompt */}
      {stage === 'proposing' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex justify-center px-4">
          <div className="pointer-events-auto rounded-xl bg-[#161517]/92 border border-white/10 text-white px-5 py-3 shadow-xl flex flex-wrap items-center justify-center gap-3">
            <span className="text-xs sm:text-sm text-stone-200">{t.answerPrompt}</span>
            <button
              type="button"
              onClick={() => setStage('proposal_modal')}
              className="px-5 py-2 rounded-full bg-[#c83b5c] hover:bg-[#b22f4f] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.answerButton} {config.senderName}
            </button>
          </div>
        </div>
      )}

      {/* Stage 4: Kiss Prompt ("Theo wants to kiss you") */}
      {stage === 'kiss_prompt' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-8 z-20 flex justify-center px-4">
          <div className="pointer-events-auto rounded-full bg-[#1a1817]/94 border border-white/10 text-white pl-6 pr-2.5 py-2 shadow-2xl flex items-center gap-4">
            <span className="text-sm font-medium whitespace-nowrap">
              {config.kissPrompt}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDeclineKiss}
                className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-stone-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.notNow}
              </button>
              <button
                type="button"
                onClick={handleAcceptKiss}
                className="px-5 py-1.5 rounded-full bg-[#8f9d6c] hover:bg-[#7d8b5b] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.yes}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stage 5: Slow-Motion Orbit Ending Controls (Replay & Share) */}
      {(stage === 'accepted' || stage === 'kissing') && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex justify-center px-4">
          <div className="pointer-events-auto rounded-xl bg-[#161517]/92 border border-white/10 text-white px-4 py-2.5 shadow-xl flex flex-wrap items-center justify-center gap-2.5">
            {stage === 'accepted' && (
              <button
                type="button"
                onClick={handleAcceptKiss}
                className="px-4 py-1.5 rounded-md bg-[#c83b5c] hover:bg-[#b22f4f] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Heart className="w-3.5 h-3.5" />
                {t.kissButton} {config.senderName}
              </button>
            )}
            <button
              type="button"
              onClick={handleReplay}
              className="px-3.5 py-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.replay}
            </button>
            <button
              type="button"
              onClick={handleShareQuick}
              className="px-3.5 py-1.5 rounded-md bg-white text-stone-900 hover:bg-stone-100 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {shareCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  {t.copied}
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  {t.share}
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Interactive Proposal Wall Modal */}
      {stage === 'proposal_modal' && (
        <ProposalOverlay
          config={config}
          noCount={noCount}
          accepted={accepted}
          t={t}
          onClickYes={handleProposalYes}
          onClickNo={handleProposalNo}
          onClose={handleCloseProposalModal}
        />
      )}

      {/* Mini Floor Plan Map Modal */}
      {mapOpen && (
        <FloorPlanMapModal
          rooms={rooms}
          currentRoomId={currentRoomId}
          t={t}
          onTeleport={handleTeleportRoom}
          onTeleportProposal={handleGoToProposal}
          onClose={() => setMapOpen(false)}
        />
      )}

      {/* Love Letter Desk Modal */}
      {letterOpen && (
        <LoveLetterModal
          title={config.loveLetterTitle}
          body={config.loveLetterBody}
          senderName={config.senderName}
          recipientName={config.recipientName}
          t={t}
          onClose={() => setLetterOpen(false)}
        />
      )}

      {/* Memory Jar Modal */}
      {jarOpen && (
        <MemoryJarModal
          notes={config.memoryJarNotes}
          t={t}
          onClose={() => setJarOpen(false)}
        />
      )}

      {/* Memory Frame Lightbox */}
      {lightboxState && (
        <MemoryLightbox
          memories={lightboxState.list}
          activeIndex={lightboxState.index}
          t={t}
          onChangeIndex={(nextIdx) =>
            setLightboxState((prev) => (prev ? { ...prev, index: nextIdx } : null))
          }
          onClose={() => setLightboxState(null)}
        />
      )}

      {/* Customize & Decorate Studio Modal */}
      {customizeOpen && (
        <CustomizeModal
          config={config}
          currentRoomId={currentRoomId}
          t={t}
          onApply={handleApplyConfig}
          onClose={() => setCustomizeOpen(false)}
        />
      )}
    </div>
  );
}
