import { createClient, SupabaseClient } from '@supabase/supabase-js';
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

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

function requireClient(): SupabaseClient {
  if (!supabase) {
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
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
  if (isSafeHttpUrl(trimmed)) return trimmed;

  if (!supabase) return '';
  const cleanPath = trimmed.replace(/^\/+/, '');
  if (cleanPath.includes('..')) return '';
  const { data } = supabase.storage.from('photos').getPublicUrl(cleanPath);
  return data.publicUrl;
}

export async function fetchMuseumSettings(): Promise<MuseumSettings> {
  const client = requireClient();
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
  const client = requireClient();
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
  const client = requireClient();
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
  const client = requireClient();
  const combinedNames = `${customization.yourName.trim() || DEFAULT_CUSTOMIZATION.yourName} & ${
    customization.partnerName.trim() || DEFAULT_CUSTOMIZATION.partnerName
  }`;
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
  const client = requireClient();
  const ascending = sortOrder === 'asc';
  const { data, error } = await client
    .from('memories')
    .select('id, title, caption, date, image_path')
    .order('date', { ascending });

  if (error) throw error;
  return (data || []) as MemoryRecord[];
}

export async function uploadPhotoToBucket(file: File): Promise<string> {
  const client = requireClient();

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Please choose a JPEG, PNG, WebP, AVIF, or GIF image.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image must be 15 MB or smaller.');
  }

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
  const client = requireClient();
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
  const client = requireClient();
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
  const client = requireClient();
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
  const client = requireClient();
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
