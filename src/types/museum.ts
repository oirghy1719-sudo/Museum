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

export interface MuseumCustomization {
  museumTitle: string;
  yourName: string;
  partnerName: string;
  language: LanguageCode;
  roomThemes: RoomThemesMap;
  leftOutfit: AvatarOutfit;
  rightOutfit: AvatarOutfit;
  decorItems: PlacedDecorItem[];
}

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
  leftOutfit: 'default',
  rightOutfit: 'default',
  decorItems: [],
};
