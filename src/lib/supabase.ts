import { createClient, Session, SupabaseClient } from '@supabase/supabase-js';
import {
  DEFAULT_CUSTOMIZATION,
  DEFAULT_SETTINGS,
  MemoryRecord,
  MuseumCustomization,
  MuseumSettings,
  SortOrder,
} from '../types/museum';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const hasRealSupabase = Boolean(supabaseUrl && supabaseAnonKey);
// Always report configured so the museum boots immediately using the local fallback store
// when Supabase environment variables are not provided.
export const isSupabaseConfigured = true;

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

// --- In-memory / localStorage fallback when Supabase env vars are absent ---
const MOCK_STORE_KEY = 'our_museum_mock_store_v1';
const MOCK_SESSION_KEY = 'our_museum_mock_session_v1';

interface MockStore {
  settings: MuseumSettings;
  customization: Partial<MuseumCustomization> | null;
  memories: MemoryRecord[];
}

const DEFAULT_SEED_MEMORIES: MemoryRecord[] = [
  {
    id: 'seed-1',
    title: 'First Shared Laugh',
    caption: 'The afternoon a spontaneous joke turned into hours of effortless conversation.',
    date: '2023-02-14',
    image_path: '/src/assets/images/memory_first_laugh_1796123503680.jpg',
  },
  {
    id: 'seed-2',
    title: 'Corner Café Morning',
    caption: 'Two warm cups, quiet sunlight through the window, and nowhere else to be.',
    date: '2023-05-20',
    image_path: '/src/assets/images/memory_cafe_date_1796123504214.jpg',
  },
  {
    id: 'seed-3',
    title: 'Under One Umbrella',
    caption: 'Caught in an evening downpour, laughing all the way down the cobblestone street.',
    date: '2023-08-11',
    image_path: '/src/assets/images/memory_rainy_umbrella_1796123505418.jpg',
  },
  {
    id: 'seed-4',
    title: 'Golden Hour Walk',
    caption: 'Walking hand-in-hand as the sky softened into amber and rose.',
    date: '2024-01-06',
    image_path: '/src/assets/images/memory_sunset_walk_1796123504903.jpg',
  },
  {
    id: 'seed-5',
    title: 'Midnight Stargazing',
    caption: 'Counting constellations under a quiet sky and making wishes for the years ahead.',
    date: '2024-06-15',
    image_path: '/src/assets/images/memory_stargazing_1796123505164.jpg',
  },
  {
    id: 'seed-6',
    title: 'Polaroid Keepsake',
    caption: 'A small instant frame capturing a moment we never want to fade.',
    date: '2024-11-02',
    image_path: '/src/assets/images/memory_polaroid_kiss_1796123505458.jpg',
  },
];

let memoryStoreCache: MockStore | null = null;

function readMockStore(): MockStore {
  if (memoryStoreCache) return memoryStoreCache;

  const fallback: MockStore = {
    settings: { ...DEFAULT_SETTINGS },
    customization: null,
    memories: DEFAULT_SEED_MEMORIES.map((m) => ({ ...m })),
  };

  if (typeof window === 'undefined') {
    memoryStoreCache = fallback;
    return memoryStoreCache;
  }

  try {
    const raw = window.localStorage.getItem(MOCK_STORE_KEY);
    if (!raw) {
      memoryStoreCache = fallback;
      window.localStorage.setItem(MOCK_STORE_KEY, JSON.stringify(fallback));
      return memoryStoreCache;
    }
    const parsed = JSON.parse(raw) as Partial<MockStore>;
    memoryStoreCache = {
      settings: parsed.settings?.couple_names
        ? parsed.settings
        : { ...DEFAULT_SETTINGS },
      customization: parsed.customization ?? null,
      memories: Array.isArray(parsed.memories)
        ? parsed.memories
        : DEFAULT_SEED_MEMORIES.map((m) => ({ ...m })),
    };
    return memoryStoreCache;
  } catch {
    memoryStoreCache = fallback;
    return memoryStoreCache;
  }
}

function writeMockStore(next: MockStore): void {
  memoryStoreCache = next;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOCK_STORE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in ephemeral/private browsers
  }
}

type AuthListener = (event: string, session: Session | null) => void;
const mockAuthListeners = new Set<AuthListener>();

function loadMockSession(): Session | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MOCK_SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function saveMockSession(session: Session | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (session) {
      window.localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(MOCK_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function createMockSupabaseClient(): SupabaseClient {
  let currentSession = loadMockSession();

  const notify = (event: string, session: Session | null) => {
    for (const listener of mockAuthListeners) {
      listener(event, session);
    }
  };

  const mockAuth = {
    async getSession() {
      return { data: { session: currentSession }, error: null };
    },
    onAuthStateChange(callback: AuthListener) {
      mockAuthListeners.add(callback);
      return {
        data: {
          subscription: {
            unsubscribe: () => {
              mockAuthListeners.delete(callback);
            },
          },
        },
      };
    },
    async signInWithPassword({ email }: { email: string; password: string }) {
      const cleanEmail = email.trim() || 'curator@ourmuseum.local';
      const nowSec = Math.floor(Date.now() / 1000);
      currentSession = {
        access_token: 'mock-local-token',
        refresh_token: 'mock-local-refresh',
        expires_in: 3600,
        expires_at: nowSec + 3600,
        token_type: 'bearer',
        user: {
          id: 'local-curator-1',
          aud: 'authenticated',
          role: 'authenticated',
          email: cleanEmail,
          app_metadata: {},
          user_metadata: {},
          created_at: new Date().toISOString(),
        },
      };
      saveMockSession(currentSession);
      notify('SIGNED_IN', currentSession);
      return { data: { user: currentSession.user, session: currentSession }, error: null };
    },
    async signOut() {
      currentSession = null;
      saveMockSession(null);
      notify('SIGNED_OUT', null);
      return { error: null };
    },
  };

  return { auth: mockAuth } as unknown as SupabaseClient;
}

export const supabase: SupabaseClient | null = hasRealSupabase
  ? createClient(supabaseUrl, supabaseAnonKey)
  : createMockSupabaseClient();

function requireRealClient(): SupabaseClient {
  if (!hasRealSupabase || !supabase) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }
  return supabase;
}

export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getMemoryPhotoUrl(imagePath: string): string {
  const trimmed = (imagePath || '').trim();
  if (!trimmed) return '';
  if (/^(javascript|vbscript):/i.test(trimmed)) return '';
  if (/^data:image\/(jpeg|png|webp|avif|gif);base64,/i.test(trimmed)) return trimmed;
  if (/^data:/i.test(trimmed)) return '';
  if (trimmed.startsWith('blob:')) return trimmed;
  if (isSafeHttpUrl(trimmed)) return trimmed;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('..')) {
    return trimmed;
  }

  if (!hasRealSupabase || !supabase) return '';
  const cleanPath = trimmed.replace(/^\/+/, '');
  if (cleanPath.includes('..')) return '';
  const { data } = supabase.storage.from('photos').getPublicUrl(cleanPath);
  return data.publicUrl;
}

export async function fetchMuseumSettings(): Promise<MuseumSettings> {
  if (!hasRealSupabase) {
    return { ...readMockStore().settings };
  }

  const client = requireRealClient();
  const { data, error } = await client.from('settings').select('*');
  if (error) throw error;

  if (!data || data.length === 0) {
    return DEFAULT_SETTINGS;
  }

  // Primary schema: key-value rows ({ key: 'couple_names' | 'intro', value: string })
  const firstRow = data[0] as Record<string, unknown>;
  if ('key' in firstRow && 'value' in firstRow) {
    const map = new Map<string, string>();
    for (const row of data as Array<{ key?: unknown; value?: unknown }>) {
      if (typeof row.key === 'string') {
        map.set(row.key, typeof row.value === 'string' ? row.value : String(row.value ?? ''));
      }
    }
    return {
      couple_names: map.get('couple_names') || DEFAULT_SETTINGS.couple_names,
      intro: map.get('intro') || DEFAULT_SETTINGS.intro,
    };
  }

  // Fallback compatibility if settings is a single-row table
  return {
    couple_names:
      typeof firstRow.couple_names === 'string' && firstRow.couple_names
        ? firstRow.couple_names
        : DEFAULT_SETTINGS.couple_names,
    intro:
      typeof firstRow.intro === 'string' && firstRow.intro
        ? firstRow.intro
        : DEFAULT_SETTINGS.intro,
  };
}

export async function saveMuseumSettings(settings: MuseumSettings): Promise<void> {
  if (!hasRealSupabase) {
    const store = readMockStore();
    writeMockStore({
      ...store,
      settings: {
        couple_names: settings.couple_names.trim(),
        intro: settings.intro.trim(),
      },
    });
    return;
  }

  const client = requireRealClient();
  const payload = [
    { key: 'couple_names', value: settings.couple_names.trim() },
    { key: 'intro', value: settings.intro.trim() },
  ];

  const { error } = await client
    .from('settings')
    .upsert(payload, { onConflict: 'key' });
  if (error) throw error;
}

export async function fetchMuseumCustomization(): Promise<Partial<MuseumCustomization> | null> {
  if (!hasRealSupabase) {
    return readMockStore().customization;
  }

  const client = requireRealClient();
  const { data, error } = await client
    .from('settings')
    .select('value')
    .eq('key', 'museum_config')
    .maybeSingle();

  if (error || !data || typeof data.value !== 'string' || !data.value) {
    return null;
  }

  try {
    const parsed = JSON.parse(data.value) as Partial<MuseumCustomization>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveMuseumCustomization(
  customization: MuseumCustomization
): Promise<void> {
  const combinedNames = `${customization.yourName.trim() || DEFAULT_CUSTOMIZATION.yourName} & ${
    customization.partnerName.trim() || DEFAULT_CUSTOMIZATION.partnerName
  }`;

  if (!hasRealSupabase) {
    const store = readMockStore();
    writeMockStore({
      ...store,
      settings: {
        ...store.settings,
        couple_names: combinedNames,
      },
      customization: { ...customization },
    });
    return;
  }

  const client = requireRealClient();
  const payload = [
    { key: 'couple_names', value: combinedNames },
    { key: 'museum_config', value: JSON.stringify(customization) },
  ];

  const { error } = await client
    .from('settings')
    .upsert(payload, { onConflict: 'key' });
  if (error) throw error;
}

export async function fetchMemories(sortOrder: SortOrder = 'asc'): Promise<MemoryRecord[]> {
  if (!hasRealSupabase) {
    const list = [...readMockStore().memories];
    list.sort((a, b) =>
      sortOrder === 'asc'
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date)
    );
    return list;
  }

  const client = requireRealClient();
  const ascending = sortOrder === 'asc';
  const { data, error } = await client
    .from('memories')
    .select('id, title, caption, date, image_path')
    .order('date', { ascending });

  if (error) throw error;
  return (data || []) as MemoryRecord[];
}

export async function uploadPhotoToBucket(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Please choose a JPEG, PNG, WebP, AVIF, or GIF image.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image must be 15 MB or smaller.');
  }

  if (!hasRealSupabase) {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to read image file.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
  }

  const client = requireRealClient();
  const rawExt = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
  const ext = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif'].includes(rawExt) ? rawExt : 'jpg';
  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  const filePath = `memories/${Date.now()}-${uniqueId}.${ext}`;

  const { error } = await client.storage.from('photos').upload(filePath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });

  if (error) throw error;
  return filePath;
}

export async function removePhotoFromBucket(imagePath: string): Promise<void> {
  if (!hasRealSupabase) return;

  const client = requireRealClient();
  const cleanPath = (imagePath || '').trim().replace(/^\/+/, '');
  if (!cleanPath || isSafeHttpUrl(cleanPath) || cleanPath.includes('..')) {
    return;
  }
  await client.storage.from('photos').remove([cleanPath]);
}

export async function createMemory(input: {
  title: string;
  caption: string;
  date: string;
  image_path: string;
}): Promise<MemoryRecord> {
  if (!hasRealSupabase) {
    const store = readMockStore();
    const uniqueId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `mem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const record: MemoryRecord = {
      id: uniqueId,
      title: input.title.trim(),
      caption: input.caption.trim(),
      date: input.date,
      image_path: input.image_path,
      created_at: new Date().toISOString(),
    };
    writeMockStore({
      ...store,
      memories: [...store.memories, record],
    });
    return record;
  }

  const client = requireRealClient();
  const { data, error } = await client
    .from('memories')
    .insert({
      title: input.title.trim(),
      caption: input.caption.trim(),
      date: input.date,
      image_path: input.image_path,
    })
    .select('id, title, caption, date, image_path')
    .single();

  if (error) throw error;
  return data as MemoryRecord;
}

export async function updateMemory(
  id: string,
  input: {
    title: string;
    caption: string;
    date: string;
    image_path: string;
  }
): Promise<MemoryRecord> {
  if (!hasRealSupabase) {
    const store = readMockStore();
    let updated: MemoryRecord | null = null;
    const memories = store.memories.map((m) => {
      if (m.id !== id) return m;
      updated = {
        ...m,
        title: input.title.trim(),
        caption: input.caption.trim(),
        date: input.date,
        image_path: input.image_path,
      };
      return updated;
    });
    if (!updated) {
      throw new Error('Memory not found.');
    }
    writeMockStore({ ...store, memories });
    return updated;
  }

  const client = requireRealClient();
  const { data, error } = await client
    .from('memories')
    .update({
      title: input.title.trim(),
      caption: input.caption.trim(),
      date: input.date,
      image_path: input.image_path,
    })
    .eq('id', id)
    .select('id, title, caption, date, image_path')
    .single();

  if (error) throw error;
  return data as MemoryRecord;
}

export async function deleteMemory(id: string, imagePath: string): Promise<void> {
  if (!hasRealSupabase) {
    const store = readMockStore();
    writeMockStore({
      ...store,
      memories: store.memories.filter((m) => m.id !== id),
    });
    return;
  }

  const client = requireRealClient();
  const { error } = await client.from('memories').delete().eq('id', id);
  if (error) throw error;
  await removePhotoFromBucket(imagePath);
}

export function formatExhibitionDate(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    return dt.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    });
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
