export interface MemoryRecord {
  id: string;
  title: string;
  caption: string;
  date: string;
  image_path: string;
  created_at?: string;
}

export interface MuseumSettings {
  couple_names: string;
  intro: string;
}

export type ViewMode = 'gallery' | 'timeline';
export type SortOrder = 'asc' | 'desc';

export type LanguageCode = 'en' | 'bn';
export type RoomId = 'foyer' | 'gallery' | 'sanctuary';
export type RoomTheme = 'classic' | 'bengali';
export type AvatarOutfit = 'default' | 'bengali' | 'modern';

export type DecorItemType =
  | 'marigold_garland'
  | 'alpona_rug'
  | 'brass_lamp'
  | 'diya_set'
  | 'flower_swing'
  | 'rickshaw_prop';

export interface PlacedDecorItem {
  id: string;
  type: DecorItemType;
  x: number;
  z: number;
  rotationY: number;
}

export interface RoomThemesMap {
  foyer: RoomTheme;
  gallery: RoomTheme;
  sanctuary: RoomTheme;
}

export interface RoomStarCeilingsMap {
  foyer: boolean;
  gallery: boolean;
  sanctuary: boolean;
}

export const DEFAULT_YOUTUBE_VIDEO_ID = 'AQWmqEF7Kpc';

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const seg = url.pathname.split('/').filter(Boolean)[0] || '';
      return /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : null;
    }
    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }
      const parts = url.pathname.split('/').filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') &&
        /^[a-zA-Z0-9_-]{11}$/.test(parts[1])
      ) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export interface MuseumCustomization {
  museumTitle: string;
  yourName: string;
  partnerName: string;
  language: LanguageCode;
  roomThemes: RoomThemesMap;
  starCeilings: RoomStarCeilingsMap;
  leftOutfit: AvatarOutfit;
  rightOutfit: AvatarOutfit;
  decorItems: PlacedDecorItem[];
  effectsMuted: boolean;
  youtubeVideoId: string;
  musicVolume: number;
}

export interface LoveMeterProgress {
  visitedFrameIds: string[];
  danced: boolean;
  customized: boolean;
  proposed: boolean;
  unlockedCelebrated: boolean;
}

export const DEFAULT_LOVE_METER: LoveMeterProgress = {
  visitedFrameIds: [],
  danced: false,
  customized: false,
  proposed: false,
  unlockedCelebrated: false,
};

export const DEFAULT_SETTINGS: MuseumSettings = {
  couple_names: 'Our Love Story',
  intro:
    'A quiet, enduring collection of the mornings, travels, and small everyday moments that built our world together.',
};

export function parsePartnerNames(coupleNames: string): {
  yourName: string;
  partnerName: string;
} {
  const raw = (coupleNames || '').trim();
  const parts = raw
    .split(/\s*(?:&|and|\+|ও|এবং)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    return { yourName: parts[0], partnerName: parts[1] };
  }
  if (parts.length === 1 && parts[0] && parts[0] !== DEFAULT_SETTINGS.couple_names) {
    return { yourName: parts[0], partnerName: 'My Love' };
  }
  return { yourName: 'Partner 1', partnerName: 'Partner 2' };
}

export const DEFAULT_CUSTOMIZATION: MuseumCustomization = {
  museumTitle: 'Our Museum',
  yourName: 'Partner 1',
  partnerName: 'Partner 2',
  language: 'en',
  roomThemes: {
    foyer: 'classic',
    gallery: 'classic',
    sanctuary: 'classic',
  },
  starCeilings: {
    foyer: false,
    gallery: false,
    sanctuary: false,
  },
  leftOutfit: 'default',
  rightOutfit: 'default',
  decorItems: [],
  effectsMuted: false,
  youtubeVideoId: DEFAULT_YOUTUBE_VIDEO_ID,
  musicVolume: 75,
};
