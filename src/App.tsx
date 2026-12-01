import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import {
  AlertCircle,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Clock,
  Heart,
  Loader2,
  Music2,
  RotateCcw,
  SlidersHorizontal,
  Square,
} from 'lucide-react';
import { museumAudio } from './audio/museumAudio';
import { AdminPage } from './components/AdminPage';
import { CustomizePanel } from './components/CustomizePanel';
import { Header } from './components/Header';
import { MemoryLightbox } from './components/MemoryLightbox';
import { MuseumViewport, TourTargetRequest } from './components/MuseumViewport';
import { ProposalOverlay } from './components/ProposalOverlay';
import { SetupNotice } from './components/SetupNotice';
import { TimelineView } from './components/TimelineView';
import { VirtualJoystick } from './components/VirtualJoystick';
import { getTranslations } from './i18n/translations';
import {
  fetchMemories,
  fetchMuseumCustomization,
  fetchMuseumSettings,
  isSupabaseConfigured,
  saveMuseumCustomization,
  supabase,
} from './lib/supabase';
import { AvatarStage } from './three/avatars';
import {
  DEFAULT_CUSTOMIZATION,
  DEFAULT_SETTINGS,
  DecorItemType,
  MemoryRecord,
  MuseumCustomization,
  MuseumSettings,
  parsePartnerNames,
  SortOrder,
  ViewMode,
} from './types/museum';

function readRoute(): '/' | '/admin' {
  if (typeof window === 'undefined') return '/';
  return window.location.pathname.startsWith('/admin') ? '/admin' : '/';
}

export default function App() {
  const [route, setRoute] = useState<'/' | '/admin'>(() => readRoute());
  const [viewMode, setViewMode] = useState<ViewMode>('gallery');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const [settings, setSettings] = useState<MuseumSettings>(DEFAULT_SETTINGS);
  const [memories, setMemories] = useState<MemoryRecord[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(isSupabaseConfigured);
  const [dataError, setDataError] = useState<string | null>(null);

  const [customization, setCustomization] = useState<MuseumCustomization>(
    DEFAULT_CUSTOMIZATION
  );
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [selectedDecorId, setSelectedDecorId] = useState<string | null>(null);
  const [savingCustomize, setSavingCustomize] = useState(false);
  const [customizeFeedback, setCustomizeFeedback] = useState<string | null>(null);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);

  // Play Cinematic Intro only on first load (unless replayed from Customize)
  const [stage, setStage] = useState<AvatarStage>(() =>
    readRoute() === '/' && isSupabaseConfigured ? 'intro' : 'tour'
  );
  const [introCurtainVisible, setIntroCurtainVisible] = useState(true);
  const [introTextVisible, setIntroTextVisible] = useState(false);
  const [introNonce, setIntroNonce] = useState(0);

  const [activeExhibit, setActiveExhibit] = useState<number>(-1);
  const [noCount, setNoCount] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [tourRequest, setTourRequest] = useState<TourTargetRequest | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const joystickVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const t = useMemo(() => getTranslations(customization.language), [customization.language]);
  const yourName = customization.yourName.trim() || 'Partner 1';
  const partnerName = customization.partnerName.trim() || 'Partner 2';
  const displayCoupleNames = `${yourName} & ${partnerName}`;
  const museumTitle = customization.museumTitle.trim() || 'Our Museum';

  // Trigger smooth title fade-in during dark intro screen
  useEffect(() => {
    if (stage !== 'intro') return;
    setIntroCurtainVisible(true);
    setIntroTextVisible(false);
    const timer = window.setTimeout(() => setIntroTextVisible(true), 120);
    return () => clearTimeout(timer);
  }, [stage, introNonce]);

  // Client-side SPA route synchronization
  useEffect(() => {
    const onPopState = () => {
      setRoute(readRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: '/' | '/admin') => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Supabase Auth session listener
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) {
          setSession(data.session ?? null);
          setAuthLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession ?? null);
        setAuthLoading(false);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Load settings, optional customization, & memories from Supabase
  const loadMuseumData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    setDataError(null);
    try {
      const [loadedSettings, loadedMemories, savedCustom] = await Promise.all([
        fetchMuseumSettings(),
        fetchMemories(sortOrder),
        fetchMuseumCustomization(),
      ]);
      setSettings(loadedSettings);
      setMemories(loadedMemories);

      const parsed = parsePartnerNames(loadedSettings.couple_names);
      setCustomization((prev) => ({
        ...prev,
        ...(savedCustom || {}),
        museumTitle: savedCustom?.museumTitle || prev.museumTitle || 'Our Museum',
        yourName: savedCustom?.yourName || parsed.yourName,
        partnerName: savedCustom?.partnerName || parsed.partnerName,
        roomThemes: savedCustom?.roomThemes || prev.roomThemes,
        decorItems: Array.isArray(savedCustom?.decorItems)
          ? savedCustom.decorItems
          : prev.decorItems,
      }));
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Unable to load collection from Supabase.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [sortOrder]);

  useEffect(() => {
    void loadMuseumData();
  }, [loadMuseumData]);

  useEffect(() => {
    document.title = `${displayCoupleNames} — ${museumTitle}`;
  }, [displayCoupleNames, museumTitle]);

  useEffect(() => {
    museumAudio.setProposalSoftness(stage === 'proposing' || stage === 'proposal_modal');
  }, [stage]);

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

  useEffect(() => {
    return () => {
      museumAudio.dispose();
    };
  }, []);

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    museumAudio.setMuted(next);
    if (!next) museumAudio.startMusic();
  };

  const handleIntroDoorOpen = useCallback(() => {
    setIntroCurtainVisible(false);
    if (!muted) {
      museumAudio.fadeInIntroMusic();
    }
  }, [muted]);

  const handleFinishIntro = useCallback(() => {
    setIntroCurtainVisible(false);
    setStage('tour');
  }, []);

  const handleSkipIntro = () => {
    setIntroCurtainVisible(false);
    if (!muted) {
      museumAudio.startMusic(1.2);
      museumAudio.playDoorChime();
    }
    setTourRequest({ type: 'reset', nonce: Date.now() });
    setStage('tour');
  };

  const handleReplayIntro = () => {
    setCustomizeOpen(false);
    setViewMode('gallery');
    setActiveExhibit(-1);
    setIntroNonce((n) => n + 1);
    setStage('intro');
  };

  const handleStartDance = () => {
    if (muted) {
      setMuted(false);
      museumAudio.setMuted(false);
    }
    museumAudio.startMusic();
    setCustomizeOpen(false);
    setStage('dance');
  };

  const handleStopDance = useCallback(() => {
    setStage((curr) => (curr === 'dance' ? 'tour' : curr));
  }, []);

  const handleWalkToExhibit = (idx: number) => {
    setActiveExhibit(idx);
    setStage('tour');
    setTourRequest({ type: 'exhibit', index: idx, nonce: Date.now() });
  };

  const handleNextStop = () => {
    const nextIdx = activeExhibit + 1;
    if (nextIdx < memories.length) {
      handleWalkToExhibit(nextIdx);
    } else {
      handleGoToSurprise();
    }
  };

  const handleGoToSurprise = () => {
    setActiveExhibit(memories.length);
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

  const handleProposalYes = () => {
    setAccepted(true);
    museumAudio.playCelebrationChord();
  };

  const handleProposalNo = () => {
    setNoCount((c) => c + 1);
    museumAudio.playSoftBoop();
  };

  const handleCloseProposalModal = () => {
    if (accepted) {
      setStage('kiss_prompt');
    } else {
      setStage('proposing');
    }
  };

  const handleAcceptKiss = () => {
    museumAudio.playKissSparkle();
    setStage('kissing');
  };

  const handleDeclineKiss = () => {
    setStage('accepted');
  };

  const handleReplay = () => {
    setAccepted(false);
    setNoCount(0);
    setActiveExhibit(-1);
    setLightboxIndex(null);
    setTourRequest({ type: 'reset', nonce: Date.now() });
    setStage('tour');
  };

  const handleAddDecor = (type: DecorItemType) => {
    const id = `decor-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const count = customization.decorItems.length;
    const xOffset = ((count % 3) - 1) * 1.4;
    const zPos = 7.2 - (count % 4) * 1.6;
    setCustomization((prev) => ({
      ...prev,
      decorItems: [
        ...prev.decorItems,
        { id, type, x: xOffset, z: zPos, rotationY: 0 },
      ],
    }));
    setSelectedDecorId(id);
  };

  const handleMoveDecor = useCallback((id: string, x: number, z: number) => {
    setCustomization((prev) => ({
      ...prev,
      decorItems: prev.decorItems.map((it) => (it.id === id ? { ...it, x, z } : it)),
    }));
  }, []);

  const handleRotateDecor = (id: string, deltaRad: number) => {
    setCustomization((prev) => ({
      ...prev,
      decorItems: prev.decorItems.map((it) =>
        it.id === id ? { ...it, rotationY: it.rotationY + deltaRad } : it
      ),
    }));
  };

  const handleDeleteDecor = (id: string) => {
    setCustomization((prev) => ({
      ...prev,
      decorItems: prev.decorItems.filter((it) => it.id !== id),
    }));
    setSelectedDecorId((curr) => (curr === id ? null : curr));
  };

  const handleSaveCustomizeToSupabase = async () => {
    if (!session?.user) return;
    setSavingCustomize(true);
    setCustomizeFeedback(null);
    try {
      await saveMuseumCustomization(customization);
      await loadMuseumData();
      setCustomizeFeedback(t.savedNotice);
    } catch (err) {
      setCustomizeFeedback(
        err instanceof Error ? err.message : 'Unable to save settings.'
      );
    } finally {
      setSavingCustomize(false);
    }
  };

  const is3DView = route === '/' && viewMode === 'gallery' && isSupabaseConfigured;

  return (
    <div
      className={
        is3DView
          ? 'relative w-screen h-screen overflow-hidden bg-[#eae5dc] select-none flex flex-col'
          : 'min-h-screen flex flex-col bg-[#EFEAE1] text-[#181617]'
      }
    >
      <Header
        route={route}
        viewMode={viewMode}
        museumTitle={museumTitle}
        language={customization.language}
        isLoggedIn={Boolean(session?.user)}
        muted={muted}
        onToggleMute={handleToggleMute}
        onNavigate={navigate}
        onSelectView={setViewMode}
        onSignOut={() => void handleSignOut()}
      />

      {route === '/admin' ? (
        <AdminPage
          session={session}
          authLoading={authLoading}
          settings={settings}
          memories={memories}
          onDataChanged={loadMuseumData}
        />
      ) : !isSupabaseConfigured ? (
        <main className="flex-1 mx-auto max-w-6xl w-full px-4 sm:px-6 py-10">
          <SetupNotice />
        </main>
      ) : viewMode === 'timeline' ? (
        <main className="flex-1 mx-auto max-w-6xl w-full px-4 sm:px-6 py-8 sm:py-12">
          <div className="pb-6 border-b border-[#D8CFC0] flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs tracking-widest uppercase text-[#7B7267]">
                {t.chronologicalCollection}
              </p>
              <h1 className="mt-1 font-serif-display text-3xl sm:text-5xl font-semibold text-[#181617]">
                {displayCoupleNames}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[#5B534B]">{settings.intro}</p>
            </div>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              className="min-h-[40px] px-4 py-2 rounded-full border border-[#D8CFC0] bg-[#FBF9F4] hover:bg-white text-xs font-medium text-[#181617] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#c83b5c]" aria-hidden="true" />
              <span>{sortOrder === 'asc' ? t.oldestToNewest : t.newestToOldest}</span>
            </button>
          </div>

          {loadingData ? (
            <div className="py-24 text-center">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#c83b5c]" />
              <p className="mt-3 text-sm text-[#6E655B]">{t.loadingTimeline}</p>
            </div>
          ) : dataError ? (
            <div
              role="alert"
              className="my-10 p-6 bg-rose-50 border border-rose-200 rounded-md text-rose-900 flex items-start gap-3 max-w-2xl mx-auto"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-700" aria-hidden="true" />
              <div>
                <h2 className="font-serif-display text-xl font-semibold">
                  Could Not Load Memories
                </h2>
                <p className="mt-1 text-sm">{dataError}</p>
              </div>
            </div>
          ) : memories.length === 0 ? (
            <div className="my-12 p-10 text-center bg-[#FBF9F4] border border-[#DFD7C8] rounded-md max-w-xl mx-auto">
              <h2 className="font-serif-display text-2xl font-semibold">{t.noMemoriesYet}</h2>
              <p className="mt-2 text-sm text-[#5B534B]">{t.noMemoriesHint}</p>
            </div>
          ) : (
            <div className="pt-8">
              <TimelineView
                memories={memories}
                onSelectMemory={(idx) => setLightboxIndex(idx)}
              />
            </div>
          )}
        </main>
      ) : (
        /* Full-Screen 3D Museum Viewport */
        <div className="relative flex-1 w-full overflow-hidden">
          {webglError ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#f4efe7]">
              <h1 className="font-serif-display text-4xl font-semibold text-stone-900">
                {displayCoupleNames}
              </h1>
              <p className="mt-3 max-w-md text-sm text-stone-600">{webglError}</p>
            </div>
          ) : (
            <MuseumViewport
              customization={customization}
              memories={memories}
              stage={stage}
              introNonce={introNonce}
              selectedDecorId={selectedDecorId}
              noCount={noCount}
              accepted={accepted}
              joystickVecRef={joystickVecRef}
              tourRequest={tourRequest}
              onSelectMemoryIndex={(idx) => setLightboxIndex(idx)}
              onReachProposalZone={handleReachProposalZone}
              onOpenProposalModal={handleOpenProposalModal}
              onIntroDoorOpen={handleIntroDoorOpen}
              onFinishIntro={handleFinishIntro}
              onStopDance={handleStopDance}
              onSelectDecor={setSelectedDecorId}
              onMoveDecor={handleMoveDecor}
              onWebglError={setWebglError}
            />
          )}

          {/* Feature 1: CINEMATIC INTRO OVERLAY (Dark Title Fade -> Doors Swing Open + Skip) */}
          {stage === 'intro' && (
            <>
              <div
                className={`pointer-events-none fixed inset-0 z-30 bg-[#0d0b0c] flex flex-col items-center justify-center px-6 text-center transition-opacity duration-1000 ease-out ${
                  introCurtainVisible ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div
                  className={`transition-all duration-1000 ease-out ${
                    introTextVisible
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-3'
                  }`}
                >
                  <p className="text-xs tracking-[0.22em] uppercase text-[#c9aa6e]">
                    {museumTitle}
                  </p>
                  <h1 className="mt-3 font-serif-display text-4xl sm:text-6xl font-semibold text-[#fbf7ef]">
                    {displayCoupleNames}
                  </h1>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSkipIntro}
                className="fixed bottom-6 right-5 z-40 px-5 py-2.5 rounded-full bg-[#161517]/90 hover:bg-[#2a2729] border border-white/20 text-[#FAF6EF] text-xs font-semibold shadow-lg cursor-pointer transition-colors whitespace-nowrap"
              >
                {t.skipIntro}
              </button>
            </>
          )}

          {/* Stage 1: Walking Tour Controls (Virtual Joystick + Collapsible Bottom Dock) */}
          {stage === 'tour' && (
            <>
              <VirtualJoystick
                onChange={(vec) => {
                  joystickVecRef.current = vec;
                }}
              />

              <div
                className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(95vw,820px)] transition-transform duration-300 ${
                  hudCollapsed ? 'translate-y-[calc(100%-32px)]' : 'translate-y-0'
                }`}
              >
                <div className="flex justify-center mb-1.5">
                  <button
                    type="button"
                    onClick={() => setHudCollapsed((v) => !v)}
                    className="px-3 py-1 rounded-md bg-[#161517]/88 text-stone-200 hover:text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer shadow-sm"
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

                <div className="rounded-xl bg-[#161517]/92 border border-white/10 text-white px-4 py-3 shadow-xl">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {memories.map((mem, idx) => (
                        <button
                          key={mem.id}
                          type="button"
                          onClick={() => handleWalkToExhibit(idx)}
                          className={`px-2.5 py-1.5 rounded-md text-xs font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                            activeExhibit === idx
                              ? 'bg-[#c83b5c] text-white'
                              : 'bg-white/10 text-stone-200 hover:bg-white/20'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {memories.length > 0 && (
                        <button
                          type="button"
                          onClick={handleNextStop}
                          className="px-3 py-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {activeExhibit < memories.length - 1
                            ? t.nextMemory
                            : t.walkToEnd}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleStartDance}
                        className="px-3 py-1.5 rounded-md bg-[#d4a64a]/90 hover:bg-[#c5963a] text-[#181617] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Music2 className="w-3.5 h-3.5" />
                        <span>{t.dance}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCustomizeFeedback(null);
                          setCustomizeOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>{t.customize}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleGoToSurprise}
                        className="px-3.5 py-1.5 rounded-md bg-[#c83b5c] hover:bg-[#b22f4f] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Heart className="w-3.5 h-3.5" />
                        <span>{t.surprise}</span>
                      </button>
                    </div>
                  </div>

                  <p className="mt-2 text-[11px] text-stone-400">{t.controlsHint}</p>
                </div>
              </div>
            </>
          )}

          {/* Feature 2: DANCE MOMENT STOP BAR */}
          {stage === 'dance' && (
            <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex justify-center px-4">
              <div className="pointer-events-auto rounded-full bg-[#161517]/92 border border-white/15 text-white pl-5 pr-2 py-2 shadow-xl flex items-center gap-3">
                <span className="text-xs sm:text-sm text-stone-200 whitespace-nowrap">
                  {t.danceHint}
                </span>
                <button
                  type="button"
                  onClick={handleStopDance}
                  className="px-4 py-1.5 rounded-full bg-[#c83b5c] hover:bg-[#b22f4f] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>{t.stopDance}</span>
                </button>
              </div>
            </div>
          )}

          {/* Stage 2: Kneeling Proposal Prompt */}
          {stage === 'proposing' && (
            <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex justify-center px-4">
              <div className="pointer-events-auto rounded-xl bg-[#161517]/92 border border-white/10 text-white px-5 py-3 shadow-xl flex flex-wrap items-center justify-center gap-3">
                <span className="text-xs sm:text-sm text-stone-200">
                  {t.proposalPrompt}
                </span>
                <button
                  type="button"
                  onClick={() => setStage('proposal_modal')}
                  className="px-5 py-2 rounded-full bg-[#c83b5c] hover:bg-[#b22f4f] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t.answerAction(yourName)}
                </button>
              </div>
            </div>
          )}

          {/* Stage 4: Kiss Prompt */}
          {stage === 'kiss_prompt' && (
            <div className="pointer-events-none fixed inset-x-0 bottom-8 z-20 flex justify-center px-4">
              <div className="pointer-events-auto rounded-full bg-[#1a1817]/94 border border-white/10 text-white pl-6 pr-2.5 py-2 shadow-2xl flex items-center gap-4">
                <span className="text-sm font-medium whitespace-nowrap">
                  {t.kissQuestion(yourName)}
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

          {/* Stage 5: Slow-motion Kiss Orbit Finale Controls */}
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
                    {t.kissPartner(yourName)}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReplay}
                  className="px-3.5 py-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.replayMuseum}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('timeline')}
                  className="px-3.5 py-1.5 rounded-md bg-white text-stone-900 hover:bg-stone-100 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Clock className="w-3.5 h-3.5" />
                  {t.viewTimeline}
                </button>
              </div>
            </div>
          )}

          {/* Interactive Proposal Wall Modal */}
          {stage === 'proposal_modal' && (
            <ProposalOverlay
              senderName={yourName}
              language={customization.language}
              noCount={noCount}
              accepted={accepted}
              onClickYes={handleProposalYes}
              onClickNo={handleProposalNo}
              onClose={handleCloseProposalModal}
            />
          )}

          {/* Customize Panel (General / Decorate / Outfits) */}
          <CustomizePanel
            open={customizeOpen}
            customization={customization}
            selectedDecorId={selectedDecorId}
            isLoggedIn={Boolean(session?.user)}
            savingToSupabase={savingCustomize}
            saveFeedback={customizeFeedback}
            onClose={() => setCustomizeOpen(false)}
            onChange={setCustomization}
            onAddDecor={handleAddDecor}
            onSelectDecor={setSelectedDecorId}
            onRotateDecor={handleRotateDecor}
            onDeleteDecor={handleDeleteDecor}
            onReplayIntro={handleReplayIntro}
            onSaveToSupabase={() => void handleSaveCustomizeToSupabase()}
          />
        </div>
      )}

      {/* Museum Lightbox (shared across 3D Museum & Timeline) */}
      <MemoryLightbox
        memories={memories}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </div>
  );
}
