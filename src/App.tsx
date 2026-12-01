import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import {
  AlertCircle,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Heart,
  Loader2,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Square,
} from 'lucide-react';
import { museumAudio } from './audio/museumAudio';
import { AdminPage } from './components/AdminPage';
import { CustomizePanel } from './components/CustomizePanel';
import { Header } from './components/Header';
import { LoveMeterWidget } from './components/LoveMeterWidget';
import { MemoryLightbox } from './components/MemoryLightbox';
import { MuseumViewport, TourTargetRequest } from './components/MuseumViewport';
import { ProposalOverlay } from './components/ProposalOverlay';
import { SetupNotice } from './components/SetupNotice';
import { TimelineView } from './components/TimelineView';
import { VirtualJoystick } from './components/VirtualJoystick';
import { YouTubeMusicHandle, YouTubeMusicPlayer } from './components/YouTubeMusicPlayer';
import { getTranslations } from './i18n/translations';
import {
  fetchMemories,
  fetchMuseumCustomization,
  fetchMuseumSettings,
  getMemoryPhotoUrl,
  isSupabaseConfigured,
  saveMuseumCustomization,
  supabase,
} from './lib/supabase';
import { AvatarStage } from './three/avatars';
import {
  DEFAULT_CUSTOMIZATION,
  DEFAULT_LOVE_METER,
  DEFAULT_SETTINGS,
  DEFAULT_YOUTUBE_VIDEO_ID,
  DecorItemType,
  extractYouTubeVideoId,
  LoveMeterProgress,
  MemoryRecord,
  MuseumCustomization,
  MuseumSettings,
  parsePartnerNames,
  SortOrder,
  ViewMode,
} from './types/museum';

const LOVE_METER_STORAGE_KEY = 'our_museum_love_meter_v1';

function loadLoveMeterFromStorage(): LoveMeterProgress {
  if (typeof window === 'undefined') return DEFAULT_LOVE_METER;
  try {
    const raw = window.localStorage.getItem(LOVE_METER_STORAGE_KEY);
    if (!raw) return DEFAULT_LOVE_METER;
    const parsed = JSON.parse(raw) as Partial<LoveMeterProgress>;
    return {
      visitedFrameIds: Array.isArray(parsed.visitedFrameIds)
        ? parsed.visitedFrameIds.filter((id): id is string => typeof id === 'string')
        : [],
      danced: Boolean(parsed.danced),
      customized: Boolean(parsed.customized),
      proposed: Boolean(parsed.proposed),
      unlockedCelebrated: Boolean(parsed.unlockedCelebrated),
    };
  } catch {
    return DEFAULT_LOVE_METER;
  }
}

function readRoute(): '/' | '/admin' {
  if (typeof window === 'undefined') return '/';
  return window.location.pathname.startsWith('/admin') ? '/admin' : '/';
}

function readIsEditMode(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hash.toLowerCase().includes('#edit');
}

export default function App() {
  const [route, setRoute] = useState<'/' | '/admin'>(() => readRoute());
  const [isEditMode, setIsEditMode] = useState<boolean>(() => readIsEditMode());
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

  // Start on "Tap to begin" entrance screen so YouTube player is cued & unlocked on tap
  const [stage, setStage] = useState<AvatarStage>(() =>
    readRoute() === '/' && isSupabaseConfigured ? 'entrance' : 'tour'
  );
  const [introCurtainVisible, setIntroCurtainVisible] = useState(false);
  const [introTextVisible, setIntroTextVisible] = useState(false);
  const [introNonce, setIntroNonce] = useState(0);

  const [activeExhibit, setActiveExhibit] = useState<number>(-1);
  const [noCount, setNoCount] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [musicPaused, setMusicPaused] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [autoTourPaused, setAutoTourPaused] = useState(false);
  const [activeCaption, setActiveCaption] = useState<{
    index: number;
    memory: MemoryRecord;
  } | null>(null);
  const [tourRequest, setTourRequest] = useState<TourTargetRequest | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Love Meter state (persisted locally so progress survives reload)
  const [loveMeter, setLoveMeter] = useState<LoveMeterProgress>(() =>
    loadLoveMeterFromStorage()
  );
  const [secretToast, setSecretToast] = useState<'unlocked' | 'locked' | null>(null);

  // Memory Flash + Countdown + Curtain orchestration state
  const [flashIndex, setFlashIndex] = useState(0);
  const [flashEnding, setFlashEnding] = useState(false);
  const [countdownStep, setCountdownStep] = useState<'3' | '2' | '1' | 'curtain_open'>('3');

  // Post-dance Hand-Heart Photo, Camera Flash, Ring-Giving Notice & Share Feedback
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [heartFlashActive, setHeartFlashActive] = useState(false);
  const [ringGivenNotice, setRingGivenNotice] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const joystickVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const ytPlayerRef = useRef<YouTubeMusicHandle | null>(null);

  const t = useMemo(() => getTranslations(customization.language), [customization.language]);
  const yourName = customization.yourName.trim() || 'Partner 1';
  const partnerName = customization.partnerName.trim() || 'Partner 2';
  const displayCoupleNames = `${yourName} & ${partnerName}`;
  const museumTitle = customization.museumTitle.trim() || 'Our Museum';

  const validMemoryIds = useMemo(() => new Set(memories.map((m) => m.id)), [memories]);
  const visitedValidCount = useMemo(
    () => loveMeter.visitedFrameIds.filter((id) => validMemoryIds.has(id)).length,
    [loveMeter.visitedFrameIds, validMemoryIds]
  );

  const loveMeterPercent = useMemo(() => {
    if (memories.length === 0) {
      return stage === 'final' || loveMeter.danced || loveMeter.proposed ? 100 : 0;
    }
    const ratio = Math.min(visitedValidCount, memories.length) / memories.length;
    return Math.min(100, Math.round(ratio * 100));
  }, [memories.length, visitedValidCount, stage, loveMeter.danced, loveMeter.proposed]);

  const secretUnlocked = loveMeterPercent >= 100;

  useEffect(() => {
    try {
      window.localStorage.setItem(LOVE_METER_STORAGE_KEY, JSON.stringify(loveMeter));
    } catch {
      // Ignore storage quota errors
    }
  }, [loveMeter]);

  // Celebrate when Love Meter first reaches 100% (never block guided viewer flow with a toast)
  useEffect(() => {
    if (secretUnlocked && !loveMeter.unlockedCelebrated) {
      museumAudio.playKissSparkle();
      setLoveMeter((prev) => ({ ...prev, unlockedCelebrated: true }));
      if (isEditMode) {
        setSecretToast('unlocked');
      }
    }
  }, [secretUnlocked, loveMeter.unlockedCelebrated, isEditMode]);

  useEffect(() => {
    if (!secretToast) return;
    const timer = window.setTimeout(() => setSecretToast(null), 5500);
    return () => clearTimeout(timer);
  }, [secretToast]);

  useEffect(() => {
    if (stage === 'intro') {
      setIntroTextVisible(true);
    }
  }, [stage]);

  // Memory Flash slideshow before proposal (~1.6s per photo)
  useEffect(() => {
    if (stage !== 'memory_flash') return;
    if (memories.length === 0) {
      setStage('countdown');
      return;
    }
    setFlashIndex(0);
    setFlashEnding(false);

    let idx = 0;
    const interval = window.setInterval(() => {
      idx += 1;
      if (idx >= memories.length) {
        window.clearInterval(interval);
        setFlashEnding(true);
        window.setTimeout(() => {
          setStage((curr) => (curr === 'memory_flash' ? 'countdown' : curr));
        }, 550);
      } else {
        setFlashIndex(idx);
      }
    }, 1650);

    return () => {
      window.clearInterval(interval);
    };
  }, [stage, memories.length]);

  // Countdown ("3... 2... 1...") + Heartbeat + Curtain open -> Ring Close-up
  useEffect(() => {
    if (stage !== 'countdown') return;
    setCountdownStep('3');
    museumAudio.playHeartbeat(0.75, true);

    const t2 = window.setTimeout(() => {
      setCountdownStep('2');
      museumAudio.playHeartbeat(0.8, true);
    }, 1000);

    const t1 = window.setTimeout(() => {
      setCountdownStep('1');
      museumAudio.playHeartbeat(0.85, true);
    }, 2000);

    const tCurtain = window.setTimeout(() => {
      setCountdownStep('curtain_open');
      museumAudio.playDoorChime();
    }, 3000);

    const tDone = window.setTimeout(() => {
      setStage((curr) => (curr === 'countdown' ? 'ring_closeup' : curr));
    }, 4100);

    return () => {
      window.clearTimeout(t2);
      window.clearTimeout(t1);
      window.clearTimeout(tCurtain);
      window.clearTimeout(tDone);
    };
  }, [stage]);

  // Ring Box close-up (~3s) -> Proposal Yes/No Screen
  useEffect(() => {
    if (stage !== 'ring_closeup') return;
    const timer = window.setTimeout(() => {
      setStage((curr) => (curr === 'ring_closeup' ? 'proposal_modal' : curr));
    }, 3000);
    return () => clearTimeout(timer);
  }, [stage]);

  // Yes Celebration (~4.25s: kneeling ring-giving 0..2.15s + joyful standing celebration 2.15..4.25s)
  useEffect(() => {
    if (stage !== 'yes_celebration') {
      setRingGivenNotice(false);
      return;
    }
    setRingGivenNotice(false);
    const ringTimer = window.setTimeout(() => {
      setRingGivenNotice(true);
    }, 1200);
    const timer = window.setTimeout(() => {
      setStage((curr) => (curr === 'yes_celebration' ? 'kiss_prompt' : curr));
    }, 4250);
    return () => {
      window.clearTimeout(ringTimer);
      window.clearTimeout(timer);
    };
  }, [stage]);

  useEffect(() => {
    if (!heartFlashActive) return;
    const timer = window.setTimeout(() => setHeartFlashActive(false), 450);
    return () => clearTimeout(timer);
  }, [heartFlashActive]);

  useEffect(() => {
    if (!shareFeedback) return;
    const timer = window.setTimeout(() => setShareFeedback(null), 3000);
    return () => clearTimeout(timer);
  }, [shareFeedback]);

  // Kissing scene (~4.6s) -> automatically begins romantic Western ballroom dance
  useEffect(() => {
    if (stage !== 'kissing') return;
    const timer = window.setTimeout(() => {
      setLoveMeter((prev) => (prev.danced ? prev : { ...prev, danced: true }));
      setStage((curr) => (curr === 'kissing' ? 'dance' : curr));
    }, 4600);
    return () => clearTimeout(timer);
  }, [stage]);

  // Client-side SPA route & #edit hash synchronization
  useEffect(() => {
    const syncLocation = () => {
      setRoute(readRoute());
      const edit = readIsEditMode();
      setIsEditMode(edit);
      if (!edit) {
        setCustomizeOpen(false);
      }
    };
    window.addEventListener('popstate', syncLocation);
    window.addEventListener('hashchange', syncLocation);
    return () => {
      window.removeEventListener('popstate', syncLocation);
      window.removeEventListener('hashchange', syncLocation);
    };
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
      const validSavedYt = extractYouTubeVideoId(savedCustom?.youtubeVideoId || '');
      setCustomization((prev) => ({
        ...prev,
        ...(savedCustom || {}),
        museumTitle: savedCustom?.museumTitle || prev.museumTitle || 'Our Museum',
        yourName: savedCustom?.yourName || parsed.yourName,
        partnerName: savedCustom?.partnerName || parsed.partnerName,
        roomThemes: savedCustom?.roomThemes || prev.roomThemes,
        starCeilings: savedCustom?.starCeilings || prev.starCeilings,
        effectsMuted:
          typeof savedCustom?.effectsMuted === 'boolean'
            ? savedCustom.effectsMuted
            : prev.effectsMuted,
        youtubeVideoId: validSavedYt || prev.youtubeVideoId || DEFAULT_YOUTUBE_VIDEO_ID,
        musicVolume:
          typeof savedCustom?.musicVolume === 'number'
            ? savedCustom.musicVolume
            : prev.musicVolume,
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
    museumAudio.setProposalSoftness(
      stage === 'memory_flash' ||
        stage === 'countdown' ||
        stage === 'ring_closeup' ||
        stage === 'proposing' ||
        stage === 'proposal_modal'
    );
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
  };

  const handleTogglePauseMusic = () => {
    if (musicPaused) {
      ytPlayerRef.current?.resume();
    } else {
      ytPlayerRef.current?.pause();
    }
  };

  const handleTapToBegin = () => {
    // Synchronously start YouTube playback inside the tap handler for mobile audio support
    ytPlayerRef.current?.startFromUserGesture();
    museumAudio.unlock();
    setAutoTourPaused(false);
    setActiveCaption(null);
    setIntroCurtainVisible(false);
    setIntroNonce((n) => n + 1);
    setStage('intro');
  };

  const handleIntroDoorOpen = useCallback(() => {
    setIntroCurtainVisible(false);
  }, []);

  const handleFinishIntro = useCallback(() => {
    setIntroCurtainVisible(false);
    setAutoTourPaused(false);
    setStage('tour');
  }, []);

  const handleSkipIntro = () => {
    setIntroCurtainVisible(false);
    setAutoTourPaused(false);
    if (!muted) {
      museumAudio.playDoorChime();
    }
    setTourRequest({ type: 'reset', nonce: Date.now() });
    setStage('tour');
  };

  const handleReplayIntro = () => {
    setCustomizeOpen(false);
    setViewMode('gallery');
    setActiveExhibit(-1);
    setActiveCaption(null);
    setAutoTourPaused(false);
    setIntroCurtainVisible(false);
    setIntroNonce((n) => n + 1);
    setStage('intro');
  };

  const handleVisitFrame = useCallback((memoryId: string) => {
    setLoveMeter((prev) => {
      if (prev.visitedFrameIds.includes(memoryId)) return prev;
      return {
        ...prev,
        visitedFrameIds: [...prev.visitedFrameIds, memoryId],
      };
    });
  }, []);

  const handleUpdateCustomization = useCallback(
    (updater: (prev: MuseumCustomization) => MuseumCustomization) => {
      setCustomization(updater);
      setLoveMeter((prev) => (prev.customized ? prev : { ...prev, customized: true }));
    },
    []
  );

  const handleEnterSecretRoom = useCallback(() => {
    setCustomizeOpen(false);
    setStage('tour');
    setTourRequest({ type: 'secret_room', nonce: Date.now() });
  }, []);

  const handleClickSecretDoor = useCallback(() => {
    if (secretUnlocked) {
      handleEnterSecretRoom();
    } else {
      setSecretToast('locked');
    }
  }, [secretUnlocked, handleEnterSecretRoom]);

  const handleStartDance = () => {
    if (muted) {
      setMuted(false);
      museumAudio.setMuted(false);
    }
    if (musicPaused) {
      ytPlayerRef.current?.resume();
    }
    setCustomizeOpen(false);
    setCapturedPhotoUrl(null);
    setHeartFlashActive(false);
    setShareFeedback(null);
    setLoveMeter((prev) => (prev.danced ? prev : { ...prev, danced: true }));
    setStage('dance');
  };

  const handlePauseAutoTourByUser = useCallback(() => {
    setAutoTourPaused(true);
  }, []);

  const handleStopDance = useCallback(() => {
    setStage((curr) => (curr === 'dance' ? 'tour' : curr));
  }, []);

  const handleFinishDance = useCallback(() => {
    setLoveMeter((prev) => (prev.danced ? prev : { ...prev, danced: true }));
    setCapturedPhotoUrl(null);
    setHeartFlashActive(false);
    setShareFeedback(null);
    setStage((curr) => (curr === 'dance' ? 'heart_pose' : curr));
  }, []);

  const handleTriggerHeartFlash = useCallback(() => {
    setHeartFlashActive(true);
  }, []);

  const handleCaptureHeartPhoto = useCallback((dataUrl: string) => {
    setCapturedPhotoUrl(dataUrl);
  }, []);

  const handleFinishHeartPose = useCallback(() => {
    setStage((curr) => (curr === 'heart_pose' ? 'final' : curr));
  }, []);

  const handleDanceAgain = () => {
    if (muted) {
      setMuted(false);
      museumAudio.setMuted(false);
    }
    if (musicPaused) {
      ytPlayerRef.current?.resume();
    }
    setCapturedPhotoUrl(null);
    setHeartFlashActive(false);
    setShareFeedback(null);
    setStage('dance');
  };

  const handleReplayFullExperience = () => {
    setAccepted(false);
    setNoCount(0);
    setActiveExhibit(-1);
    setActiveCaption(null);
    setAutoTourPaused(false);
    setLightboxIndex(null);
    setCapturedPhotoUrl(null);
    setHeartFlashActive(false);
    setShareFeedback(null);
    setIntroCurtainVisible(false);
    setIntroNonce((n) => n + 1);
    setStage('intro');
  };

  const handleWalkToExhibit = (idx: number) => {
    setActiveExhibit(idx);
    if (memories[idx]) {
      handleVisitFrame(memories[idx].id);
    }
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
    setCustomizeOpen(false);
    setLoveMeter((prev) => (prev.proposed ? prev : { ...prev, proposed: true }));
    setTourRequest({ type: 'proposal', nonce: Date.now() });
    setStage(memories.length > 0 ? 'memory_flash' : 'countdown');
  };

  const handleReachProposalZone = useCallback(() => {
    setLoveMeter((prev) => (prev.proposed ? prev : { ...prev, proposed: true }));
    setStage((curr) => {
      if (curr !== 'tour') return curr;
      return memories.length > 0 ? 'memory_flash' : 'countdown';
    });
  }, [memories.length]);

  const handleOpenProposalModal = useCallback(() => {
    setStage((curr) => {
      if (
        curr === 'tour' ||
        curr === 'ring_closeup' ||
        curr === 'proposing' ||
        curr === 'accepted'
      ) {
        return 'proposal_modal';
      }
      return curr;
    });
  }, []);

  const handleProposalYes = () => {
    setAccepted(true);
    museumAudio.playYesChime();
    setStage('yes_celebration');
  };

  const handleProposalNo = () => {
    setNoCount((c) => c + 1);
    museumAudio.playSoftBoop();
  };

  const handleCloseProposalModal = () => {
    if (accepted) {
      setStage('kiss_prompt');
    } else if (isEditMode) {
      setStage('proposing');
    }
  };

  const handleAcceptKiss = () => {
    museumAudio.playKissSparkle();
    setStage('kissing');
  };

  const handleDeclineKiss = () => {
    if (!isEditMode) {
      setLoveMeter((prev) => (prev.danced ? prev : { ...prev, danced: true }));
      setStage('dance');
    } else {
      setStage('accepted');
    }
  };

  const handleReplay = () => {
    setAccepted(false);
    setNoCount(0);
    setActiveExhibit(-1);
    setActiveCaption(null);
    setAutoTourPaused(false);
    setLightboxIndex(null);
    setCapturedPhotoUrl(null);
    setHeartFlashActive(false);
    setShareFeedback(null);
    setTourRequest({ type: 'reset', nonce: Date.now() });
    setStage('tour');
  };

  const handleSaveFramedPhoto = () => {
    if (!capturedPhotoUrl) return;
    const a = document.createElement('a');
    a.href = capturedPhotoUrl;
    a.download = `${yourName}-${partnerName}-forever.png`
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleShareFramedPhoto = async () => {
    const shareTitle = `${displayCoupleNames} — ${museumTitle}`;
    const shareText = t.finalForeverHeadline(yourName, partnerName);
    try {
      if (
        capturedPhotoUrl &&
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function'
      ) {
        const res = await fetch(capturedPhotoUrl);
        const blob = await res.blob();
        const file = new File([blob], 'our-museum-forever.png', { type: 'image/png' });
        const canShareFiles =
          typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
        if (canShareFiles) {
          await navigator.share({ title: shareTitle, text: shareText, files: [file] });
          setShareFeedback(t.sharedNotice);
          return;
        }
        await navigator.share({ title: shareTitle, text: shareText, url: window.location.href });
        setShareFeedback(t.sharedNotice);
        return;
      }
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: shareTitle, text: shareText, url: window.location.href });
        setShareFeedback(t.sharedNotice);
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareFeedback(t.linkCopied);
    } catch {
      handleSaveFramedPhoto();
    }
  };

  const handleAddDecor = (type: DecorItemType) => {
    const id = `decor-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const count = customization.decorItems.length;
    const xOffset = ((count % 3) - 1) * 1.4;
    const zPos = 7.2 - (count % 4) * 1.6;
    handleUpdateCustomization((prev) => ({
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
    handleUpdateCustomization((prev) => ({
      ...prev,
      decorItems: prev.decorItems.map((it) =>
        it.id === id ? { ...it, rotationY: it.rotationY + deltaRad } : it
      ),
    }));
  };

  const handleDeleteDecor = (id: string) => {
    handleUpdateCustomization((prev) => ({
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
        isEditMode={isEditMode}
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
              secretUnlocked={secretUnlocked}
              neonActive={
                (stage === 'countdown' && countdownStep === 'curtain_open') ||
                stage === 'ring_closeup' ||
                stage === 'proposing' ||
                stage === 'proposal_modal' ||
                stage === 'yes_celebration' ||
                stage === 'kiss_prompt' ||
                stage === 'kissing' ||
                stage === 'accepted' ||
                stage === 'heart_pose' ||
                stage === 'final'
              }
              proposalCurtainOpen={
                (stage === 'countdown' && countdownStep === 'curtain_open') ||
                stage === 'ring_closeup' ||
                stage === 'proposing' ||
                stage === 'proposal_modal' ||
                stage === 'yes_celebration' ||
                stage === 'kiss_prompt' ||
                stage === 'kissing' ||
                stage === 'accepted' ||
                stage === 'dance' ||
                stage === 'heart_pose' ||
                stage === 'final'
              }
              autoTourPaused={autoTourPaused}
              joystickVecRef={joystickVecRef}
              tourRequest={tourRequest}
              onSelectMemoryIndex={(idx) => {
                if (memories[idx]) handleVisitFrame(memories[idx].id);
                setLightboxIndex(idx);
              }}
              onVisitFrame={handleVisitFrame}
              onClickSecretDoor={handleClickSecretDoor}
              onReachProposalZone={handleReachProposalZone}
              onOpenProposalModal={handleOpenProposalModal}
              onIntroDoorOpen={handleIntroDoorOpen}
              onFinishIntro={handleFinishIntro}
              onPauseAutoTourByUser={handlePauseAutoTourByUser}
              onActiveFrameCaption={setActiveCaption}
              onFinishDance={handleFinishDance}
              onStopDance={handleStopDance}
              onTriggerHeartFlash={handleTriggerHeartFlash}
              onCaptureHeartPhoto={handleCaptureHeartPhoto}
              onFinishHeartPose={handleFinishHeartPose}
              onSelectDecor={setSelectedDecorId}
              onMoveDecor={handleMoveDecor}
              onWebglError={setWebglError}
            />
          )}

          {/* Love Meter Floating Widget (top-right during 3D exploration, never blocks guided flow) */}
          {stage !== 'entrance' &&
            stage !== 'intro' &&
            stage !== 'memory_flash' &&
            stage !== 'countdown' &&
            stage !== 'heart_pose' &&
            stage !== 'final' && (
              <LoveMeterWidget
                language={customization.language}
                progress={loveMeter}
                percent={loveMeterPercent}
                totalFrames={memories.length}
                isEditMode={isEditMode}
                onEnterSecretRoom={handleEnterSecretRoom}
              />
            )}

          {/* Secret Room Unlocked / Door Hint Toast */}
          {secretToast && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2.5 rounded-full bg-[#161517] border border-[#d4a64a]/60 text-[#fbf8f3] text-xs font-medium shadow-xl flex items-center gap-2.5 whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5 text-[#f6d57a] shrink-0" />
              {secretToast === 'unlocked' ? (
                <>
                  <span>{t.loveMeterUnlocked}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSecretToast(null);
                      handleEnterSecretRoom();
                    }}
                    className="px-3 py-1 rounded-full bg-[#d4a64a] text-[#181617] font-semibold cursor-pointer"
                  >
                    {t.visitSecretRoom}
                  </button>
                </>
              ) : (
                <span>
                  {t.secretDoorLabel} ({loveMeterPercent}% / 100%)
                </span>
              )}
            </div>
          )}

          {/* Entrance "Tap to begin" Screen (YouTube player cued behind; tap unlocks mobile audio & opens doors) */}
          {stage === 'entrance' && (
            <div className="fixed inset-0 z-30 bg-[#0d0b0c]/88 flex flex-col items-center justify-center px-6 text-center">
              <p className="text-xs tracking-[0.22em] uppercase text-[#c9aa6e]">
                {museumTitle}
              </p>
              <h1 className="mt-3 font-serif-display text-4xl sm:text-6xl font-semibold text-[#fbf7ef]">
                {displayCoupleNames}
              </h1>
              <button
                type="button"
                onClick={handleTapToBegin}
                className="mt-8 px-8 py-3.5 rounded-full bg-[#c83b5c] hover:bg-[#b12e4e] text-white text-sm font-semibold shadow-xl cursor-pointer transition-transform hover:scale-105"
              >
                {t.tapToBegin}
              </button>
            </div>
          )}

          {/* Feature 1: CINEMATIC INTRO OVERLAY (Doors Swing Open + Skip) */}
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

          {/* Proposal Memory Flash Slideshow (before Countdown) */}
          {stage === 'memory_flash' && memories[flashIndex] && (() => {
            const mem = memories[flashIndex];
            const imgUrl = getMemoryPhotoUrl(mem.image_path);
            return (
              <div
                className={`fixed inset-0 z-30 bg-[#0d0b0d]/95 flex flex-col items-center justify-center px-5 py-8 transition-opacity duration-500 ${
                  flashEnding ? 'opacity-0' : 'opacity-100'
                }`}
              >
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#d9ae4e] mb-4">
                  {t.memoryFlashTitle}
                </p>

                <div
                  key={mem.id}
                  className="w-full max-w-md rounded-2xl overflow-hidden bg-[#1b1819] border border-white/15 shadow-2xl animate-memory-card"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#241f20]">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={mem.title}
                        className="w-full h-full object-cover animate-memory-zoom"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-6 text-center font-serif-display text-2xl text-[#f5efe6]">
                        {mem.title}
                      </div>
                    )}
                  </div>
                  <div className="p-5 text-center">
                    <p className="font-serif-display text-2xl font-semibold text-[#fbf8f3]">
                      {mem.title}
                    </p>
                    {mem.caption && (
                      <p className="mt-1.5 text-xs sm:text-sm text-[#cfc6ba] leading-relaxed">
                        {mem.caption}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Countdown ("3... 2... 1...") + 3D Velvet Curtain Reveal on Proposal Board */}
          {stage === 'countdown' && (
            <div
              className={`pointer-events-none fixed inset-0 z-30 flex items-center justify-center transition-colors duration-700 ${
                countdownStep === 'curtain_open' ? 'bg-transparent' : 'bg-[#0d0b0c]/32'
              }`}
            >
              {countdownStep !== 'curtain_open' && (
                <div
                  key={countdownStep}
                  className="relative z-10 font-serif-display text-8xl sm:text-9xl font-semibold text-[#fbf6ed] drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] animate-countdown-pop select-none"
                >
                  {countdownStep}
                </div>
              )}
            </div>
          )}

          {/* Ring Box Close-up Caption */}
          {stage === 'ring_closeup' && (
            <div className="pointer-events-none fixed inset-x-0 bottom-8 z-20 flex justify-center px-4">
              <div className="rounded-full bg-[#161517] border border-[#d4a64a]/45 text-[#fbf8f3] px-6 py-2.5 shadow-xl text-sm font-serif-display tracking-wide">
                {t.ringCloseupCaption(yourName)}
              </div>
            </div>
          )}

          {/* Stage 1: Walking Tour Controls (Virtual Joystick + Soft Photo Caption + Viewer/Edit Controls) */}
          {stage === 'tour' && (
            <>
              <VirtualJoystick
                onChange={(vec) => {
                  joystickVecRef.current = vec;
                }}
              />

              {activeCaption && (
                <div
                  key={activeCaption.memory.id}
                  className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-20 w-[min(92vw,520px)] px-4 transition-all duration-500 animate-memory-card ${
                    isEditMode ? 'bottom-28 sm:bottom-28' : 'bottom-16 sm:bottom-20'
                  }`}
                >
                  <div className="rounded-2xl bg-[#161517]/88 border border-[#d4a64a]/35 text-[#fbf8f3] px-5 py-3.5 shadow-2xl text-center">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#d9ae4e]">
                      {String(activeCaption.index + 1).padStart(2, '0')} /{' '}
                      {String(Math.max(memories.length, 1)).padStart(2, '0')}
                      {activeCaption.memory.date ? ` · ${activeCaption.memory.date}` : ''}
                    </p>
                    <p className="mt-0.5 font-serif-display text-xl sm:text-2xl font-semibold leading-snug">
                      {activeCaption.memory.title}
                    </p>
                    {activeCaption.memory.caption && (
                      <p className="mt-1 text-xs sm:text-sm text-[#dcd3c7] leading-relaxed">
                        {activeCaption.memory.caption}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {!isEditMode ? (
                <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex justify-center px-4">
                  <button
                    type="button"
                    onClick={() => setAutoTourPaused((p) => !p)}
                    className="pointer-events-auto px-4 py-2 rounded-full bg-[#161517]/90 hover:bg-[#262326] border border-white/15 text-[#FAF6EF] text-xs font-medium shadow-xl inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {autoTourPaused ? (
                      <>
                        <Play className="w-3.5 h-3.5 text-[#d4a64a] fill-[#d4a64a]" />
                        <span>{t.continueTour}</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5 text-[#d4a64a]" />
                        <span>{t.pauseTour}</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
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
                        <button
                          type="button"
                          onClick={() => setAutoTourPaused((p) => !p)}
                          className="px-3 py-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {autoTourPaused ? (
                            <Play className="w-3.5 h-3.5 text-[#d4a64a]" />
                          ) : (
                            <Pause className="w-3.5 h-3.5 text-[#d4a64a]" />
                          )}
                          <span>{autoTourPaused ? t.continueTour : t.pauseTour}</span>
                        </button>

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
              )}
            </>
          )}

          {/* Feature 2: DANCE MOMENT STOP BAR (Edit mode only; viewer mode flows cleanly to Final screen) */}
          {stage === 'dance' && isEditMode && (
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

          {/* Stage 3.5: Ring-Giving & Celebration Banner on Yes */}
          {stage === 'yes_celebration' && (
            <div className="pointer-events-none fixed inset-x-0 top-16 sm:top-20 z-20 flex justify-center px-4">
              <div className="rounded-full bg-[#161517]/90 border border-[#f47296]/50 text-[#fbf8f3] px-6 py-2.5 shadow-2xl flex items-center gap-2.5">
                <Heart className="w-4 h-4 text-[#f47296] fill-[#f47296] shrink-0" />
                <span className="font-serif-display text-base sm:text-xl font-semibold tracking-wide">
                  {ringGivenNotice
                    ? t.ringGivenCaption(yourName, partnerName)
                    : t.proposalAccepted}
                </span>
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

          {/* Stage 5: Slow-motion Kiss Orbit (Edit mode quick controls) */}
          {stage === 'accepted' && isEditMode && (
            <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex justify-center px-4">
              <div className="pointer-events-auto rounded-xl bg-[#161517]/92 border border-white/10 text-white px-4 py-2.5 shadow-xl flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleAcceptKiss}
                  className="px-4 py-1.5 rounded-md bg-[#c83b5c] hover:bg-[#b22f4f] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Heart className="w-3.5 h-3.5" />
                  {t.kissPartner(yourName)}
                </button>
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

          {/* Stage 5.5: Smiling Hand-Heart Photo Pose + Camera Flash */}
          {stage === 'heart_pose' && (
            <div className="pointer-events-none fixed inset-x-0 bottom-8 z-20 flex justify-center px-4">
              <div className="rounded-full bg-[#161517]/90 border border-[#d4a64a]/50 text-[#fbf8f3] px-6 py-2.5 shadow-xl text-sm font-serif-display tracking-wide">
                {t.heartPoseCaption}
              </div>
            </div>
          )}

          {heartFlashActive && (
            <div className="pointer-events-none fixed inset-0 z-40 bg-white/95 animate-pulse" />
          )}

          {/* Stage 6: Final Screen with Framed Hand-Heart Keepsake Photo & Share Options */}
          {stage === 'final' && (
            <div className="fixed inset-0 z-30 bg-[#0d0b0c]/88 overflow-y-auto flex flex-col items-center justify-center px-5 py-6 text-center animate-memory-card">
              {capturedPhotoUrl && (
                <div className="mb-5 w-full max-w-[260px] sm:max-w-[310px] rounded-xl border border-[#d4a64a]/55 bg-[#1b1512] p-2 shadow-2xl">
                  <img
                    src={capturedPhotoUrl}
                    alt={displayCoupleNames}
                    className="w-full h-auto rounded-lg block"
                  />
                </div>
              )}

              <p className="text-xs tracking-[0.22em] uppercase text-[#c9aa6e]">
                {museumTitle}
              </p>
              <h2 className="mt-2 max-w-2xl font-serif-display text-2xl sm:text-4xl font-semibold text-[#fbf7ef] leading-snug">
                {t.finalForeverHeadline(yourName, partnerName)}
              </h2>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => void handleShareFramedPhoto()}
                  className="px-5 py-2.5 rounded-full bg-[#d4a64a] hover:bg-[#c39539] text-[#181617] text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{t.sharePhoto}</span>
                </button>

                {capturedPhotoUrl && (
                  <button
                    type="button"
                    onClick={handleSaveFramedPhoto}
                    className="px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-[#FAF6EF] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.savePhoto}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleReplayFullExperience}
                  className="px-5 py-2.5 rounded-full bg-white/12 hover:bg-white/22 border border-white/20 text-[#FAF6EF] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.replay}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDanceAgain}
                  className="px-5 py-2.5 rounded-full bg-[#c83b5c] hover:bg-[#b12e4e] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Music2 className="w-3.5 h-3.5" />
                  <span>{t.danceAgain}</span>
                </button>
              </div>

              {shareFeedback && (
                <p className="mt-3 text-xs font-medium text-[#f2d994]">{shareFeedback}</p>
              )}
            </div>
          )}

          {/* Interactive Proposal Wall Modal */}
          {stage === 'proposal_modal' && (
            <ProposalOverlay
              senderName={yourName}
              language={customization.language}
              noCount={noCount}
              accepted={accepted}
              allowClose={isEditMode}
              onClickYes={handleProposalYes}
              onClickNo={handleProposalNo}
              onClose={handleCloseProposalModal}
            />
          )}

          {/* Customize Panel (General / Decorate / Outfits — #edit mode only) */}
          {isEditMode && (
            <CustomizePanel
              open={customizeOpen}
              customization={customization}
              selectedDecorId={selectedDecorId}
              isLoggedIn={Boolean(session?.user)}
              muted={muted}
              musicPaused={musicPaused}
              savingToSupabase={savingCustomize}
              saveFeedback={customizeFeedback}
              onClose={() => setCustomizeOpen(false)}
              onChange={handleUpdateCustomization}
              onToggleMute={handleToggleMute}
              onTogglePauseMusic={handleTogglePauseMusic}
              onAddDecor={handleAddDecor}
              onSelectDecor={setSelectedDecorId}
              onRotateDecor={handleRotateDecor}
              onDeleteDecor={handleDeleteDecor}
              onReplayIntro={handleReplayIntro}
              onSaveToSupabase={() => void handleSaveCustomizeToSupabase()}
            />
          )}
        </div>
      )}

      {/* Persistent YouTube Mini-Player (never restarts or slows playback speed across scenes) */}
      {isSupabaseConfigured && route === '/' && (
        <YouTubeMusicPlayer
          ref={ytPlayerRef}
          videoId={customization.youtubeVideoId || DEFAULT_YOUTUBE_VIDEO_ID}
          volume={customization.musicVolume}
          muted={muted}
          volumeScale={
            stage === 'yes_celebration'
              ? 0.24
              : stage === 'memory_flash' ||
                  stage === 'countdown' ||
                  stage === 'ring_closeup' ||
                  stage === 'proposing' ||
                  stage === 'proposal_modal'
                ? 0.36
                : 1.0
          }
          language={customization.language}
          onPausedChange={setMusicPaused}
        />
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
