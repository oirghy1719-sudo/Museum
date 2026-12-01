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
  RotateCcw,
} from 'lucide-react';
import { museumAudio } from './audio/museumAudio';
import { AdminPage } from './components/AdminPage';
import { Header } from './components/Header';
import { MemoryLightbox } from './components/MemoryLightbox';
import { MuseumViewport, TourTargetRequest } from './components/MuseumViewport';
import { ProposalOverlay } from './components/ProposalOverlay';
import { SetupNotice } from './components/SetupNotice';
import { TimelineView } from './components/TimelineView';
import { VirtualJoystick } from './components/VirtualJoystick';
import {
  fetchMemories,
  fetchMuseumSettings,
  isSupabaseConfigured,
  supabase,
} from './lib/supabase';
import { AvatarStage } from './three/avatars';
import {
  DEFAULT_SETTINGS,
  MemoryRecord,
  MuseumSettings,
  SortOrder,
  ViewMode,
} from './types/museum';

function readRoute(): '/' | '/admin' {
  if (typeof window === 'undefined') return '/';
  return window.location.pathname.startsWith('/admin') ? '/admin' : '/';
}

function parseSenderName(coupleNames: string): string {
  const parts = (coupleNames || '').split(/&|and|\+/i);
  const first = parts[0]?.trim();
  return first || 'Theo';
}

export default function App() {
  const [route, setRoute] = useState<'/' | '/admin'>(() => readRoute());
  const [viewMode, setViewMode] = useState<ViewMode>('gallery');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const [settings, setSettings] = useState<MuseumSettings>(DEFAULT_SETTINGS);
  const [memories, setMemories] = useState<MemoryRecord[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(isSupabaseConfigured);
  const [dataError, setDataError] = useState<string | null>(null);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);

  // 3D Video Walkthrough state
  const [stage, setStage] = useState<AvatarStage>('entrance');
  const [activeExhibit, setActiveExhibit] = useState<number>(-1);
  const [noCount, setNoCount] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [tourRequest, setTourRequest] = useState<TourTargetRequest | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const joystickVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const senderLabel = useMemo(
    () => parseSenderName(settings.couple_names),
    [settings.couple_names]
  );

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

  // Load settings & memories from Supabase
  const loadMuseumData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    setDataError(null);
    try {
      const [loadedSettings, loadedMemories] = await Promise.all([
        fetchMuseumSettings(),
        fetchMemories(sortOrder),
      ]);
      setSettings(loadedSettings);
      setMemories(loadedMemories);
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
    if (settings.couple_names) {
      document.title = `${settings.couple_names} — Our Museum`;
    }
  }, [settings.couple_names]);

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

  const handleEnterMuseum = () => {
    museumAudio.startMusic();
    museumAudio.playDoorChime();
    setStage('tour');
    setActiveExhibit(-1);
  };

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
                Chronological Collection
              </p>
              <h1 className="mt-1 font-serif-display text-3xl sm:text-5xl font-semibold text-[#181617]">
                {settings.couple_names}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[#5B534B]">{settings.intro}</p>
            </div>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              className="min-h-[40px] px-4 py-2 rounded-full border border-[#D8CFC0] bg-[#FBF9F4] hover:bg-white text-xs font-medium text-[#181617] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#c83b5c]" aria-hidden="true" />
              <span>{sortOrder === 'asc' ? 'Oldest to Newest' : 'Newest to Oldest'}</span>
            </button>
          </div>

          {loadingData ? (
            <div className="py-24 text-center">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#c83b5c]" />
              <p className="mt-3 text-sm text-[#6E655B]">Loading timeline...</p>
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
              <h2 className="font-serif-display text-2xl font-semibold">No Memories Yet</h2>
              <p className="mt-2 text-sm text-[#5B534B]">
                Sign in at /admin to upload your first memory photograph.
              </p>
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
        /* Full-Screen 3D Museum Viewport matching the video */
        <div className="relative flex-1 w-full overflow-hidden">
          {webglError ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#f4efe7]">
              <h1 className="font-serif-display text-4xl font-semibold text-stone-900">
                {settings.couple_names}
              </h1>
              <p className="mt-3 max-w-md text-sm text-stone-600">{webglError}</p>
            </div>
          ) : (
            <MuseumViewport
              settings={settings}
              memories={memories}
              senderLabel={senderLabel}
              stage={stage}
              noCount={noCount}
              accepted={accepted}
              joystickVecRef={joystickVecRef}
              tourRequest={tourRequest}
              onSelectMemoryIndex={(idx) => setLightboxIndex(idx)}
              onReachProposalZone={handleReachProposalZone}
              onOpenProposalModal={handleOpenProposalModal}
              onWebglError={setWebglError}
            />
          )}

          {/* Stage 0: Classical Alabaster Museum Entrance Card */}
          {stage === 'entrance' && (
            <div className="pointer-events-none fixed inset-x-0 bottom-7 z-20 flex justify-center px-4">
              <div className="pointer-events-auto max-w-md w-full rounded-xl bg-[#fbf8f3]/96 border border-stone-300 shadow-xl px-6 py-5 text-center">
                <p className="text-xs font-medium text-stone-500 tracking-wide">
                  Our Museum · Curated Memories
                </p>
                <h1 className="mt-1 font-serif-display text-3xl sm:text-4xl font-semibold text-stone-900">
                  {settings.couple_names}
                </h1>
                <p className="mt-1.5 text-xs sm:text-sm text-stone-600 leading-relaxed">
                  {settings.intro}
                </p>
                <button
                  type="button"
                  onClick={handleEnterMuseum}
                  className="mt-4 w-full sm:w-auto px-8 py-2.5 rounded-full bg-[#c83b5c] hover:bg-[#b12e4e] text-white text-sm font-medium shadow-md transition-colors cursor-pointer"
                >
                  Enter Museum
                </button>
              </div>
            </div>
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
                className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(94vw,760px)] transition-transform duration-300 ${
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
                        Show Controls
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        Hide Controls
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

                    <div className="flex items-center gap-2">
                      {memories.length > 0 && (
                        <button
                          type="button"
                          onClick={handleNextStop}
                          className="px-3.5 py-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {activeExhibit < memories.length - 1
                            ? 'Next Memory'
                            : 'Walk to End'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleGoToSurprise}
                        className="px-4 py-1.5 rounded-md bg-[#c83b5c] hover:bg-[#b22f4f] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Heart className="w-3.5 h-3.5" />
                        Surprise
                      </button>
                    </div>
                  </div>

                  <p className="mt-2 text-[11px] text-stone-400">
                    Use WASD / Joystick to walk · Drag to look · Click any framed photo to inspect
                  </p>
                </div>
              </div>
            </>
          )}

          {/* Stage 2: Kneeling Proposal Prompt */}
          {stage === 'proposing' && (
            <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex justify-center px-4">
              <div className="pointer-events-auto rounded-xl bg-[#161517]/92 border border-white/10 text-white px-5 py-3 shadow-xl flex flex-wrap items-center justify-center gap-3">
                <span className="text-xs sm:text-sm text-stone-200">
                  Click the wall screen or open the question
                </span>
                <button
                  type="button"
                  onClick={() => setStage('proposal_modal')}
                  className="px-5 py-2 rounded-full bg-[#c83b5c] hover:bg-[#b22f4f] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Answer {senderLabel}
                </button>
              </div>
            </div>
          )}

          {/* Stage 4: Kiss Prompt ("Theo wants to kiss you") matching 00:16 */}
          {stage === 'kiss_prompt' && (
            <div className="pointer-events-none fixed inset-x-0 bottom-8 z-20 flex justify-center px-4">
              <div className="pointer-events-auto rounded-full bg-[#1a1817]/94 border border-white/10 text-white pl-6 pr-2.5 py-2 shadow-2xl flex items-center gap-4">
                <span className="text-sm font-medium whitespace-nowrap">
                  {senderLabel} wants to kiss you
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDeclineKiss}
                    className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-stone-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Not now
                  </button>
                  <button
                    type="button"
                    onClick={handleAcceptKiss}
                    className="px-5 py-1.5 rounded-full bg-[#8f9d6c] hover:bg-[#7d8b5b] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Yes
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
                    Kiss {senderLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReplay}
                  className="px-3.5 py-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Replay Museum
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('timeline')}
                  className="px-3.5 py-1.5 rounded-md bg-white text-stone-900 hover:bg-stone-100 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Clock className="w-3.5 h-3.5" />
                  View Timeline
                </button>
              </div>
            </div>
          )}

          {/* Interactive Proposal Wall Modal */}
          {stage === 'proposal_modal' && (
            <ProposalOverlay
              senderName={senderLabel}
              noCount={noCount}
              accepted={accepted}
              onClickYes={handleProposalYes}
              onClickNo={handleProposalNo}
              onClose={handleCloseProposalModal}
            />
          )}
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
