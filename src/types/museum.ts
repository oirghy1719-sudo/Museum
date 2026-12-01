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

export const DEFAULT_SETTINGS: MuseumSettings = {
  couple_names: 'Our Love Story',
  intro:
    'A quiet, enduring collection of the mornings, travels, and small everyday moments that built our world together.',
};
