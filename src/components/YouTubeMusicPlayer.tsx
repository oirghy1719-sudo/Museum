import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { ChevronLeft, ChevronRight, Music2 } from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import { LanguageCode } from '../types/museum';

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  mute: () => void;
  unMute: () => void;
  setVolume: (volume: number) => void;
  getPlayerState: () => number;
  loadVideoById: (opts: { videoId: string; startSeconds?: number } | string) => void;
  cueVideoById: (opts: { videoId: string; startSeconds?: number } | string) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: {
      width?: number | string;
      height?: number | string;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { target: YTPlayerInstance; data: number }) => void;
        onError?: (event: { target: YTPlayerInstance; data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window'));
  }
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return Promise.reject(new Error('Offline'));
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady();
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YT API missing'));
      }
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error('Failed to load YouTube IFrame API'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

export interface YouTubeMusicHandle {
  startFromUserGesture: () => void;
  pause: () => void;
  resume: () => void;
}

interface YouTubeMusicPlayerProps {
  videoId: string;
  volume: number;
  muted: boolean;
  volumeScale: number;
  language: LanguageCode;
  onPausedChange: (paused: boolean) => void;
}

export const YouTubeMusicPlayer = forwardRef<YouTubeMusicHandle, YouTubeMusicPlayerProps>(
  ({ videoId, volume, muted, volumeScale, language, onPausedChange }, ref) => {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const readyRef = useRef(false);
    const desiredPlayingRef = useRef(false);
    const pausedByUserRef = useRef(false);
    const prevVideoIdRef = useRef(videoId);

    const volumeRef = useRef(volume);
    const mutedRef = useRef(muted);
    const scaleRef = useRef(volumeScale);
    const onPausedChangeRef = useRef(onPausedChange);

    volumeRef.current = volume;
    mutedRef.current = muted;
    scaleRef.current = volumeScale;
    onPausedChangeRef.current = onPausedChange;

    const [collapsed, setCollapsed] = useState(false);
    const [unavailable, setUnavailable] = useState(
      () => typeof navigator !== 'undefined' && navigator.onLine === false
    );

    const t = getTranslations(language);

    const computeEffectiveVolume = () => {
      const base = Math.max(0, Math.min(100, volumeRef.current));
      if (base === 0) return 0;
      return Math.max(3, Math.round(base * Math.max(0.05, Math.min(1, scaleRef.current))));
    };

    const syncPlayerAudio = (p: YTPlayerInstance) => {
      if (mutedRef.current) {
        p.mute();
      } else {
        p.unMute();
        p.setVolume(computeEffectiveVolume());
      }
    };

    useImperativeHandle(ref, () => ({
      startFromUserGesture: () => {
        desiredPlayingRef.current = true;
        pausedByUserRef.current = false;
        onPausedChangeRef.current(false);
        const p = playerRef.current;
        if (p && readyRef.current) {
          syncPlayerAudio(p);
          p.playVideo();
        }
      },
      pause: () => {
        pausedByUserRef.current = true;
        onPausedChangeRef.current(true);
        const p = playerRef.current;
        if (p && readyRef.current) {
          p.pauseVideo();
        }
      },
      resume: () => {
        desiredPlayingRef.current = true;
        pausedByUserRef.current = false;
        onPausedChangeRef.current(false);
        const p = playerRef.current;
        if (p && readyRef.current) {
          syncPlayerAudio(p);
          p.playVideo();
        }
      },
    }));

    // Initialize official YouTube IFrame Player once (cued during "Tap to begin")
    useEffect(() => {
      let mounted = true;
      const mountEl = hostRef.current;
      if (!mountEl) return;

      const slot = document.createElement('div');
      mountEl.innerHTML = '';
      mountEl.appendChild(slot);

      const initialId = prevVideoIdRef.current;

      loadYouTubeIframeApi()
        .then((YT) => {
          if (!mounted) return;
          const player = new YT.Player(slot, {
            width: '100%',
            height: '100%',
            videoId: initialId,
            playerVars: {
              autoplay: 0,
              loop: 1,
              playlist: initialId,
              controls: 0,
              modestbranding: 1,
              rel: 0,
              playsinline: 1,
              fs: 0,
              disablekb: 1,
              enablejsapi: 1,
              origin: window.location.origin,
            },
            events: {
              onReady: (ev) => {
                if (!mounted) return;
                readyRef.current = true;
                setUnavailable(false);
                syncPlayerAudio(ev.target);
                if (desiredPlayingRef.current && !pausedByUserRef.current) {
                  ev.target.playVideo();
                }
              },
              onStateChange: (ev) => {
                if (!mounted) return;
                const state = ev.data;
                if (state === YT.PlayerState.ENDED) {
                  if (desiredPlayingRef.current && !pausedByUserRef.current) {
                    ev.target.seekTo(0, true);
                    ev.target.playVideo();
                  }
                } else if (state === YT.PlayerState.PLAYING) {
                  setUnavailable(false);
                  onPausedChangeRef.current(false);
                } else if (state === YT.PlayerState.PAUSED) {
                  if (pausedByUserRef.current) {
                    onPausedChangeRef.current(true);
                  }
                }
              },
              onError: () => {
                if (!mounted) return;
                setUnavailable(true);
              },
            },
          });
          playerRef.current = player;
        })
        .catch(() => {
          if (mounted) setUnavailable(true);
        });

      return () => {
        mounted = false;
        readyRef.current = false;
        try {
          playerRef.current?.destroy();
        } catch {
          // Ignore YT teardown errors
        }
        playerRef.current = null;
      };
    }, []);

    // Switch track cleanly when videoId changes (never restarts on scene changes)
    useEffect(() => {
      if (prevVideoIdRef.current === videoId) return;
      prevVideoIdRef.current = videoId;
      setUnavailable(false);

      const p = playerRef.current;
      if (!p || !readyRef.current) return;
      if (desiredPlayingRef.current && !pausedByUserRef.current) {
        p.loadVideoById({ videoId, startSeconds: 0 });
        syncPlayerAudio(p);
      } else {
        p.cueVideoById({ videoId, startSeconds: 0 });
      }
    }, [videoId]);

    // Sync volume, mute, and scene volumeScale without restarting or slowing playback
    useEffect(() => {
      const p = playerRef.current;
      if (!p || !readyRef.current) return;
      syncPlayerAudio(p);
    }, [volume, muted, volumeScale]);

    // Resume automatically when viewer returns to tab if music was paused by backgrounding
    useEffect(() => {
      const onVisibilityChange = () => {
        if (document.visibilityState !== 'visible') return;
        if (!desiredPlayingRef.current || pausedByUserRef.current) return;
        const p = playerRef.current;
        if (!p || !readyRef.current) return;
        try {
          const st = p.getPlayerState();
          // 1 = PLAYING, 3 = BUFFERING
          if (st !== 1 && st !== 3) {
            syncPlayerAudio(p);
            p.playVideo();
          }
        } catch {
          // Ignore transient player state error
        }
      };

      const onOffline = () => setUnavailable(true);
      const onOnline = () => {
        if (playerRef.current && readyRef.current) {
          setUnavailable(false);
          if (desiredPlayingRef.current && !pausedByUserRef.current) {
            playerRef.current.playVideo();
          }
        }
      };

      document.addEventListener('visibilitychange', onVisibilityChange);
      window.addEventListener('offline', onOffline);
      window.addEventListener('online', onOnline);
      return () => {
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('offline', onOffline);
        window.removeEventListener('online', onOnline);
      };
    }, []);

    return (
      <div className="fixed bottom-28 right-3 xl:bottom-5 xl:right-4 z-[35] flex items-center">
        <div className="rounded-lg bg-[#161517]/94 border border-white/15 p-1 shadow-lg flex items-center gap-1 text-[#FAF6EF]">
          <div
            ref={hostRef}
            className={
              unavailable
                ? 'w-px h-px overflow-hidden opacity-0 pointer-events-none'
                : collapsed
                  ? 'w-[28px] h-[22px] rounded overflow-hidden bg-black shrink-0'
                  : 'w-[90px] h-[43px] rounded overflow-hidden bg-black shrink-0'
            }
          />

          {unavailable ? (
            <span className="px-2 py-1 text-[11px] font-medium text-[#d8cfc0] whitespace-nowrap">
              {t.songUnavailable}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? t.expandPlayer : t.collapsePlayer}
              title={collapsed ? t.expandPlayer : t.collapsePlayer}
              className={`rounded bg-white/10 hover:bg-white/20 text-[#FAF6EF] flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                collapsed ? 'px-1.5 h-[22px] gap-1' : 'w-5 h-[43px]'
              }`}
            >
              {collapsed ? (
                <>
                  <Music2 className="w-3 h-3 text-[#d9ae4e]" />
                  <ChevronLeft className="w-3 h-3" />
                </>
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>
    );
  }
);

YouTubeMusicPlayer.displayName = 'YouTubeMusicPlayer';
