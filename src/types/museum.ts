import LZString from 'lz-string';

export type AspectKind = '1:1' | '3:4' | '4:3';
export type LanguageCode = 'en' | 'bn';
export type FrameStyle = 'gold' | 'wood' | 'white' | 'heart' | 'polaroid';
export type RoomTheme = 'classic' | 'garden' | 'starry' | 'beach' | 'candlelight';
export type WeatherEffect = 'none' | 'petals' | 'snow' | 'fireflies';

export type DecorItemType =
  | 'flowers'
  | 'candles'
  | 'fairy_lights'
  | 'balloons'
  | 'teddy'
  | 'bench'
  | 'neon_heart'
  | 'polaroid_string'
  | 'rug';

export interface PlacedDecorItem {
  id: string;
  roomId: string;
  type: DecorItemType;
  x: number;
  z: number;
  rotationY: number;
  customText?: string;
}

export interface MemoryExhibit {
  id: string;
  title: string;
  date: string;
  caption: string;
  imageUrl: string;
  aspect: AspectKind;
  frameStyle: FrameStyle;
}

export interface AlbumRoom {
  id: string;
  title: string;
  theme: RoomTheme;
  coverPhoto: string;
  songId: string;
  photos: MemoryExhibit[];
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  source: 'builtin' | 'mp3' | 'youtube';
  url?: string;
  builtinPreset?: 'doowop' | 'musicbox' | 'piano' | 'strings';
}

export interface AvatarAppearance {
  hairColor: string;
  topColor: string;
  sleeveColor: string;
  pantsColor: string;
  skinTone: string;
}

export interface MuseumConfig {
  language: LanguageCode;
  museumTitle: string;
  senderName: string;
  recipientName: string;
  speechBubble: string;
  proposalQuestion: string;
  yesLabel: string;
  noLabel: string;
  noPrompts: string[];
  acceptedMessage: string;
  kissPrompt: string;
  anniversaryDate: string; // YYYY-MM-DD
  loveLetterTitle: string;
  loveLetterBody: string;
  memoryJarNotes: string[];
  timeOfDay: 'day' | 'night';
  weatherEffect: WeatherEffect;
  yesSongId: string;
  tracks: MusicTrack[];
  albums: AlbumRoom[];
  decorItems: PlacedDecorItem[];
  senderStyle: AvatarAppearance;
  recipientStyle: AvatarAppearance;
}

export type ExperienceStage =
  | 'entrance'
  | 'tour'
  | 'proposing'
  | 'proposal_modal'
  | 'accepted'
  | 'kiss_prompt'
  | 'kissing';

export const BUILTIN_TRACKS: MusicTrack[] = [
  {
    id: 'track-doowop',
    title: 'Be My Forever (60s Waltz)',
    artist: 'Our Museum Quartet',
    source: 'builtin',
    builtinPreset: 'doowop',
  },
  {
    id: 'track-musicbox',
    title: 'Midnight Music Box',
    artist: 'Celesta Ensemble',
    source: 'builtin',
    builtinPreset: 'musicbox',
  },
  {
    id: 'track-piano',
    title: 'Ivory Hallway Piano',
    artist: 'Soft Keys',
    source: 'builtin',
    builtinPreset: 'piano',
  },
  {
    id: 'track-strings',
    title: 'Golden Hour Serenade',
    artist: 'Warm Strings',
    source: 'builtin',
    builtinPreset: 'strings',
  },
];

export const DEFAULT_MUSEUM_CONFIG: MuseumConfig = {
  language: 'en',
  museumTitle: 'Our Museum',
  senderName: 'Theo',
  recipientName: 'Luna',
  speechBubble: 'please say yes 🥺',
  proposalQuestion: 'Will you marry me? 🥺❤️',
  yesLabel: 'Yes',
  noLabel: 'No',
  noPrompts: [
    'are you sure? 👀',
    'think again ❤️',
    'pretty please 🥺',
    'you know you want to 🥹',
    'really really sure? 💕',
  ],
  acceptedMessage: 'forever starts now ❤️',
  kissPrompt: 'Theo wants to kiss you',
  anniversaryDate: '2024-03-14',
  loveLetterTitle: 'To My Favorite Person',
  loveLetterBody:
    'Every hallway in this museum holds a day I never want to forget. From our quiet coffees to rainy walks home, you turned ordinary afternoons into my whole world.\n\nThank you for every laugh, every gentle hand-hold, and every dream we are still going to build together. Today and every day after, I choose you.',
  memoryJarNotes: [
    'Remember how we got caught in the rain outside Café Luna and laughed the whole walk home?',
    'You still steal the warm corner of the blanket every single night — and I love it.',
    'The way your eyes light up whenever you spot a puppy across the street.',
    'Our 2 AM kitchen pancakes that tasted like pure happiness.',
    'Every song on our road trip playlist reminds me of your smile.',
  ],
  timeOfDay: 'day',
  weatherEffect: 'petals',
  yesSongId: 'track-strings',
  tracks: BUILTIN_TRACKS,
  senderStyle: {
    hairColor: '#1d1918',
    topColor: '#ef9db4',
    sleeveColor: '#f6f3ee',
    pantsColor: '#1e1e22',
    skinTone: '#ebbfa4',
  },
  recipientStyle: {
    hairColor: '#191514',
    topColor: '#ef9db4',
    sleeveColor: '#ef9db4',
    pantsColor: '#f5f4f0',
    skinTone: '#eed1bf',
  },
  albums: [
    {
      id: 'album-1',
      title: 'First Chapters',
      theme: 'classic',
      coverPhoto: '/src/assets/images/memory_first_laugh_1796123503680.jpg',
      songId: 'track-doowop',
      photos: [
        {
          id: 'mem-1',
          title: 'Where Everything Clicked',
          date: '2024-03-14',
          caption: 'The afternoon we could not stop laughing — and I knew you were my favorite place to be.',
          imageUrl: '/src/assets/images/memory_first_laugh_1796123503680.jpg',
          aspect: '1:1',
          frameStyle: 'gold',
        },
        {
          id: 'mem-2',
          title: 'Sunday Morning Lattes',
          date: '2024-05-02',
          caption: 'Corner window table, warm croissants, and hours that felt like five minutes.',
          imageUrl: '/src/assets/images/memory_cafe_date_1796123504214.jpg',
          aspect: '3:4',
          frameStyle: 'wood',
        },
      ],
    },
    {
      id: 'album-2',
      title: 'Our Trips',
      theme: 'beach',
      coverPhoto: '/src/assets/images/memory_sunset_walk_1796123504903.jpg',
      songId: 'track-piano',
      photos: [
        {
          id: 'mem-3',
          title: 'Golden Hour Along the Coast',
          date: '2024-07-19',
          caption: 'Walking hand in hand while the whole sky turned rose and amber.',
          imageUrl: '/src/assets/images/memory_sunset_walk_1796123504903.jpg',
          aspect: '4:3',
          frameStyle: 'polaroid',
        },
        {
          id: 'mem-4',
          title: 'Rain Outside Café Luna',
          date: '2024-09-28',
          caption: 'One clear umbrella, cobblestone reflections, and your laugh drowning out the rain.',
          imageUrl: '/src/assets/images/memory_rainy_umbrella_1796123505418.jpg',
          aspect: '3:4',
          frameStyle: 'white',
        },
      ],
    },
    {
      id: 'album-3',
      title: 'Starry Nights',
      theme: 'garden',
      coverPhoto: '/src/assets/images/memory_stargazing_1796123505164.jpg',
      songId: 'track-musicbox',
      photos: [
        {
          id: 'mem-5',
          title: 'Hillside String Lights',
          date: '2024-10-11',
          caption: 'Watching the city shimmer below us under the quiet evening oak tree.',
          imageUrl: '/src/assets/images/memory_stargazing_1796123505164.jpg',
          aspect: '4:3',
          frameStyle: 'gold',
        },
        {
          id: 'mem-6',
          title: 'Every Little Moment',
          date: '2025-02-14',
          caption: 'If I could frame a thousand days with you, every single wall would still feel too small.',
          imageUrl: '/src/assets/images/memory_polaroid_kiss_1796123505458.jpg',
          aspect: '1:1',
          frameStyle: 'heart',
        },
      ],
    },
  ],
  decorItems: [
    { id: 'dec-1', roomId: 'hallway', type: 'rug', x: 0, z: 3.5, rotationY: 0 },
    { id: 'dec-2', roomId: 'hallway', type: 'flowers', x: -3.2, z: 6.2, rotationY: 0 },
    { id: 'dec-3', roomId: 'hallway', type: 'flowers', x: 3.2, z: 6.2, rotationY: 0 },
    { id: 'dec-4', roomId: 'hallway', type: 'neon_heart', x: 0, z: -15.3, rotationY: 0, customText: 'Theo & Luna' },
    { id: 'dec-5', roomId: 'album-1', type: 'candles', x: -12.8, z: 5.5, rotationY: 0.4 },
    { id: 'dec-6', roomId: 'album-3', type: 'teddy', x: 12.2, z: -4.2, rotationY: -0.6 },
  ],
};

const STORAGE_KEY = 'our_museum_custom_config_v2';

export function encodeGiftHash(config: MuseumConfig): string {
  const json = JSON.stringify(config);
  const compressed = LZString.compressToEncodedURIComponent(json);
  return `#gift=${compressed}`;
}

export function decodeGiftHash(hash: string): MuseumConfig | null {
  try {
    if (!hash.startsWith('#gift=')) return null;
    const payload = hash.slice(6);
    const json = LZString.decompressFromEncodedURIComponent(payload);
    if (!json) return null;
    const parsed = JSON.parse(json) as Partial<MuseumConfig>;
    return mergeWithDefaultConfig(parsed);
  } catch {
    return null;
  }
}

export function mergeWithDefaultConfig(partial?: Partial<MuseumConfig> | null): MuseumConfig {
  if (!partial) return DEFAULT_MUSEUM_CONFIG;
  return {
    ...DEFAULT_MUSEUM_CONFIG,
    ...partial,
    senderStyle: {
      ...DEFAULT_MUSEUM_CONFIG.senderStyle,
      ...(partial.senderStyle || {}),
    },
    recipientStyle: {
      ...DEFAULT_MUSEUM_CONFIG.recipientStyle,
      ...(partial.recipientStyle || {}),
    },
    tracks:
      Array.isArray(partial.tracks) && partial.tracks.length > 0
        ? partial.tracks
        : DEFAULT_MUSEUM_CONFIG.tracks,
    albums:
      Array.isArray(partial.albums) && partial.albums.length > 0
        ? partial.albums
        : DEFAULT_MUSEUM_CONFIG.albums,
    decorItems: Array.isArray(partial.decorItems)
      ? partial.decorItems
      : DEFAULT_MUSEUM_CONFIG.decorItems,
    memoryJarNotes:
      Array.isArray(partial.memoryJarNotes) && partial.memoryJarNotes.length > 0
        ? partial.memoryJarNotes
        : DEFAULT_MUSEUM_CONFIG.memoryJarNotes,
  };
}

export function saveLocalConfig(config: MuseumConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadInitialConfig(): MuseumConfig {
  if (typeof window !== 'undefined') {
    const fromHash = decodeGiftHash(window.location.hash);
    if (fromHash) return fromHash;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return mergeWithDefaultConfig(JSON.parse(raw) as Partial<MuseumConfig>);
      }
    } catch {
      // Ignore invalid localStorage
    }
  }
  return DEFAULT_MUSEUM_CONFIG;
}

export function getAllTimelineMemories(albums: AlbumRoom[]): Array<MemoryExhibit & { albumTitle: string }> {
  const flat: Array<MemoryExhibit & { albumTitle: string }> = [];
  albums.forEach((album) => {
    album.photos.forEach((p) => {
      flat.push({ ...p, albumTitle: album.title });
    });
  });
  return flat.sort((a, b) => a.date.localeCompare(b.date));
}

export function computeAnniversaryStats(dateStr: string): {
  daysTogether: number;
  daysUntilNext: number;
} {
  const start = new Date(dateStr || '2024-03-14');
  if (Number.isNaN(start.getTime())) {
    return { daysTogether: 365, daysUntilNext: 120 };
  }
  const now = new Date();
  const msPerDay = 86400000;
  const daysTogether = Math.max(0, Math.floor((now.getTime() - start.getTime()) / msPerDay));

  const next = new Date(now.getFullYear(), start.getMonth(), start.getDate());
  if (next.getTime() < now.getTime()) {
    next.setFullYear(now.getFullYear() + 1);
  }
  const daysUntilNext = Math.max(0, Math.ceil((next.getTime() - now.getTime()) / msPerDay));
  return { daysTogether, daysUntilNext };
}
