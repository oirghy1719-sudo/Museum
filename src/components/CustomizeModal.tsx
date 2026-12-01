import React, { useState } from 'react';
import {
  Check,
  Copy,
  ImagePlus,
  Music,
  Plus,
  RotateCcw,
  RotateCw,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import {
  AlbumRoom,
  AspectKind,
  DecorItemType,
  DEFAULT_MUSEUM_CONFIG,
  encodeGiftHash,
  FrameStyle,
  MemoryExhibit,
  MuseumConfig,
  RoomTheme,
  WeatherEffect,
} from '../types/museum';

interface CustomizeModalProps {
  config: MuseumConfig;
  currentRoomId: string;
  t: Translations;
  onApply: (next: MuseumConfig) => void;
  onClose: () => void;
}

async function autoCropAndCompressImage(
  file: File,
  aspect: AspectKind
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const targetRatio =
          aspect === '3:4' ? 3 / 4 : aspect === '4:3' ? 4 / 3 : 1;
        const srcRatio = img.width / img.height;

        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;

        if (srcRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetRatio;
          sy = (img.height - sh) / 2;
        }

        const outW = aspect === '4:3' ? 640 : 480;
        const outH = Math.round(outW / targetRatio);
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const DECOR_CATALOG: Array<{ type: DecorItemType; label: string }> = [
  { type: 'flowers', label: 'Flower Vase' },
  { type: 'candles', label: 'Candle Trio' },
  { type: 'fairy_lights', label: 'Fairy Light Arch' },
  { type: 'balloons', label: 'Pastel Balloons' },
  { type: 'teddy', label: 'Teddy Bear' },
  { type: 'bench', label: 'Couple Bench' },
  { type: 'neon_heart', label: 'Heart Neon Sign' },
  { type: 'polaroid_string', label: 'Polaroid String' },
  { type: 'rug', label: 'Woven Rug' },
];

export const CustomizeModal: React.FC<CustomizeModalProps> = ({
  config,
  currentRoomId,
  t,
  onApply,
  onClose,
}) => {
  const [draft, setDraft] = useState<MuseumConfig>(() =>
    JSON.parse(JSON.stringify(config)) as MuseumConfig
  );
  const [activeTab, setActiveTab] = useState<
    'albums' | 'decorate' | 'letter' | 'music' | 'story'
  >('albums');
  const [selectedAlbumIdx, setSelectedAlbumIdx] = useState(0);
  const [neonText, setNeonText] = useState(`${config.senderName} ♥ ${config.recipientName}`);
  const [ytUrl, setYtUrl] = useState('');
  const [ytTitle, setYtTitle] = useState('');
  const [newJarNote, setNewJarNote] = useState('');
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState('');

  const activeAlbum = draft.albums[selectedAlbumIdx] || draft.albums[0];

  const updateAlbum = (idx: number, patch: Partial<AlbumRoom>) => {
    setDraft((prev) => {
      const next = [...prev.albums];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, albums: next };
    });
  };

  const handleAddAlbum = () => {
    const newAlbum: AlbumRoom = {
      id: `album-${Date.now()}`,
      title: `New Wing ${draft.albums.length + 1}`,
      theme: 'classic',
      coverPhoto: draft.albums[0]?.coverPhoto || '',
      songId: draft.tracks[0]?.id || 'track-doowop',
      photos: [
        {
          id: `mem-${Date.now()}`,
          title: 'New Memory',
          date: new Date().toISOString().slice(0, 10),
          caption: 'A favorite moment together.',
          imageUrl: draft.albums[0]?.photos[0]?.imageUrl || '',
          aspect: '1:1',
          frameStyle: 'gold',
        },
      ],
    };
    setDraft((prev) => ({ ...prev, albums: [...prev.albums, newAlbum] }));
    setSelectedAlbumIdx(draft.albums.length);
  };

  const handleDeleteAlbum = (idx: number) => {
    if (draft.albums.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      albums: prev.albums.filter((_, i) => i !== idx),
    }));
    setSelectedAlbumIdx(Math.max(0, idx - 1));
  };

  const updatePhoto = (
    albumIdx: number,
    photoIdx: number,
    patch: Partial<MemoryExhibit>
  ) => {
    setDraft((prev) => {
      const albums = [...prev.albums];
      const photos = [...albums[albumIdx].photos];
      photos[photoIdx] = { ...photos[photoIdx], ...patch };
      albums[albumIdx] = { ...albums[albumIdx], photos };
      return { ...prev, albums };
    });
  };

  const handleAddPhoto = (albumIdx: number) => {
    const newPhoto: MemoryExhibit = {
      id: `mem-${Date.now()}`,
      title: 'Sweet Moment',
      date: new Date().toISOString().slice(0, 10),
      caption: 'Captured forever in our museum.',
      imageUrl: draft.albums[0]?.photos[0]?.imageUrl || '',
      aspect: '1:1',
      frameStyle: 'gold',
    };
    setDraft((prev) => {
      const albums = [...prev.albums];
      albums[albumIdx] = {
        ...albums[albumIdx],
        photos: [...albums[albumIdx].photos, newPhoto],
      };
      return { ...prev, albums };
    });
  };

  const handleRemovePhoto = (albumIdx: number, photoIdx: number) => {
    setDraft((prev) => {
      const albums = [...prev.albums];
      if (albums[albumIdx].photos.length <= 1) return prev;
      albums[albumIdx] = {
        ...albums[albumIdx],
        photos: albums[albumIdx].photos.filter((_, i) => i !== photoIdx),
      };
      return { ...prev, albums };
    });
  };

  const handleUploadPhoto = async (
    albumIdx: number,
    photoIdx: number,
    aspect: AspectKind,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await autoCropAndCompressImage(file, aspect);
      updatePhoto(albumIdx, photoIdx, { imageUrl: dataUrl });
    } catch {
      setShareNote('Could not process that image file.');
    }
  };

  const handlePlaceDecor = (type: DecorItemType) => {
    const roomId = currentRoomId || 'hallway';
    const xOffset = (Math.random() - 0.5) * 3.0;
    const zOffset = (Math.random() - 0.5) * 3.0;
    setDraft((prev) => ({
      ...prev,
      decorItems: [
        ...prev.decorItems,
        {
          id: `dec-${Date.now()}`,
          roomId,
          type,
          x: Number(xOffset.toFixed(2)),
          z: Number(zOffset.toFixed(2)),
          rotationY: 0,
          customText: type === 'neon_heart' ? neonText : undefined,
        },
      ],
    }));
  };

  const handleUploadMp3 = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const id = `mp3-${Date.now()}`;
    setDraft((prev) => ({
      ...prev,
      tracks: [
        ...prev.tracks,
        {
          id,
          title: file.name.replace(/\.[^/.]+$/, ''),
          artist: 'Uploaded Audio',
          source: 'mp3',
          url,
        },
      ],
    }));
  };

  const handleAddYouTube = () => {
    if (!ytUrl.trim()) return;
    const id = `yt-${Date.now()}`;
    setDraft((prev) => ({
      ...prev,
      tracks: [
        ...prev.tracks,
        {
          id,
          title: ytTitle.trim() || 'YouTube Romantic Track',
          artist: 'YouTube',
          source: 'youtube',
          url: ytUrl.trim(),
        },
      ],
    }));
    setYtUrl('');
    setYtTitle('');
  };

  const handleCopyShareLink = async () => {
    onApply(draft);
    const hash = encodeGiftHash(draft);
    const fullUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    if (hash.length < 24000) {
      window.history.replaceState(null, '', hash);
    }
    setShareNote(
      fullUrl.length > 20000
        ? 'Gift link copied! Tip: use hosted image URLs if sharing very large photo collections.'
        : 'Gift link copied! All albums, decorations, letters, and notes are saved in this link.'
    );
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setShareNote(`Copy from address bar: ${fullUrl.slice(0, 52)}...`);
    }
  };

  const handleSaveAndPreview = () => {
    onApply(draft);
    const hash = encodeGiftHash(draft);
    if (hash.length < 24000) {
      window.history.replaceState(null, '', hash);
    }
    onClose();
  };

  const handleReset = () => {
    const fresh = JSON.parse(JSON.stringify(DEFAULT_MUSEUM_CONFIG)) as MuseumConfig;
    setDraft(fresh);
    onApply(fresh);
    window.history.replaceState(null, '', window.location.pathname);
    setShareNote('Reset to default museum.');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Customize Museum"
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-[#fbf8f3] border border-[#d7c8b0] shadow-2xl flex flex-col overflow-hidden rounded-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#e8dcc8] flex items-center justify-between gap-4 bg-white">
          <div>
            <h2 className="font-serif-display text-2xl font-semibold text-stone-900">
              {t.customize}
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">{t.dragItemHint}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 py-2.5 border-b border-[#e8dcc8] flex items-center gap-1.5 overflow-x-auto bg-[#f5efe5]">
          {(
            [
              ['albums', t.tabAlbums],
              ['decorate', t.tabDecorate],
              ['letter', t.tabLetterJar],
              ['music', t.tabMusic],
              ['story', t.tabStory],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === id
                  ? 'bg-white text-stone-900 shadow-xs border border-[#dcd0bc]'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {activeTab === 'albums' && activeAlbum && (
            <div className="space-y-4">
              {/* Album selector strip */}
              <div className="flex flex-wrap items-center gap-2">
                {draft.albums.map((alb, idx) => (
                  <button
                    key={alb.id}
                    type="button"
                    onClick={() => setSelectedAlbumIdx(idx)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      selectedAlbumIdx === idx
                        ? 'bg-[#c83b5c] text-white border-[#c83b5c]'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    {alb.title} ({alb.photos.length})
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleAddAlbum}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-stone-900 text-white hover:bg-stone-800 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.addAlbum}
                </button>
              </div>

              {/* Active Album Settings */}
              <div className="p-4 bg-white border border-stone-200 rounded-lg grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-stone-700">Album Title</span>
                  <input
                    type="text"
                    value={activeAlbum.title}
                    onChange={(e) => updateAlbum(selectedAlbumIdx, { title: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-stone-300 rounded-md"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-stone-700">{t.roomThemeLabel}</span>
                  <select
                    value={activeAlbum.theme}
                    onChange={(e) =>
                      updateAlbum(selectedAlbumIdx, { theme: e.target.value as RoomTheme })
                    }
                    className="w-full px-3 py-1.5 text-sm border border-stone-300 rounded-md bg-white"
                  >
                    <option value="classic">Classic Gallery</option>
                    <option value="garden">Garden With Flowers</option>
                    <option value="starry">Starry Night</option>
                    <option value="beach">Beach Sunset</option>
                    <option value="candlelight">Cozy Candlelight</option>
                  </select>
                </label>

                <div className="flex items-end gap-2">
                  <label className="flex-1 block space-y-1">
                    <span className="text-xs font-medium text-stone-700">{t.roomSongLabel}</span>
                    <select
                      value={activeAlbum.songId}
                      onChange={(e) =>
                        updateAlbum(selectedAlbumIdx, { songId: e.target.value })
                      }
                      className="w-full px-3 py-1.5 text-sm border border-stone-300 rounded-md bg-white"
                    >
                      {draft.tracks.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  {draft.albums.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteAlbum(selectedAlbumIdx)}
                      aria-label="Delete album"
                      className="p-2 text-stone-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Photos in Active Album */}
              <div className="space-y-3">
                {activeAlbum.photos.map((photo, pIdx) => (
                  <div
                    key={photo.id}
                    className="p-4 bg-white border border-stone-200 rounded-lg grid grid-cols-1 sm:grid-cols-[108px_1fr] gap-4"
                  >
                    <div className="space-y-2">
                      <div className="w-24 h-24 bg-stone-100 border border-stone-200 overflow-hidden flex items-center justify-center rounded">
                        <img
                          src={photo.imageUrl}
                          alt={photo.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <label className="inline-flex items-center gap-1 text-[11px] font-medium text-[#c83b5c] hover:underline cursor-pointer">
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>{t.uploadCrop}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleUploadPhoto(selectedAlbumIdx, pIdx, photo.aspect, e)
                          }
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        value={photo.title}
                        onChange={(e) =>
                          updatePhoto(selectedAlbumIdx, pIdx, { title: e.target.value })
                        }
                        placeholder="Title"
                        className="px-2.5 py-1.5 text-xs border border-stone-300 rounded-md"
                      />
                      <input
                        type="date"
                        value={photo.date}
                        onChange={(e) =>
                          updatePhoto(selectedAlbumIdx, pIdx, { date: e.target.value })
                        }
                        className="px-2.5 py-1.5 text-xs border border-stone-300 rounded-md"
                      />
                      <div className="flex gap-1.5">
                        <select
                          value={photo.frameStyle}
                          onChange={(e) =>
                            updatePhoto(selectedAlbumIdx, pIdx, {
                              frameStyle: e.target.value as FrameStyle,
                            })
                          }
                          className="flex-1 px-2 py-1.5 text-xs border border-stone-300 rounded-md bg-white"
                        >
                          <option value="gold">Gold Frame</option>
                          <option value="wood">Wood Frame</option>
                          <option value="white">White Gallery</option>
                          <option value="heart">Heart Frame</option>
                          <option value="polaroid">Polaroid</option>
                        </select>
                        <select
                          value={photo.aspect}
                          onChange={(e) =>
                            updatePhoto(selectedAlbumIdx, pIdx, {
                              aspect: e.target.value as AspectKind,
                            })
                          }
                          className="w-16 px-1.5 py-1.5 text-xs border border-stone-300 rounded-md bg-white"
                        >
                          <option value="1:1">1:1</option>
                          <option value="3:4">3:4</option>
                          <option value="4:3">4:3</option>
                        </select>
                        {activeAlbum.photos.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(selectedAlbumIdx, pIdx)}
                            className="p-1.5 text-stone-400 hover:text-rose-600 cursor-pointer"
                            aria-label="Delete photo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        value={photo.imageUrl}
                        onChange={(e) =>
                          updatePhoto(selectedAlbumIdx, pIdx, { imageUrl: e.target.value })
                        }
                        placeholder="Image URL"
                        className="sm:col-span-3 px-2.5 py-1.5 text-xs border border-stone-300 rounded-md text-stone-600"
                      />

                      <input
                        type="text"
                        value={photo.caption}
                        onChange={(e) =>
                          updatePhoto(selectedAlbumIdx, pIdx, { caption: e.target.value })
                        }
                        placeholder={t.captionLabel}
                        className="sm:col-span-3 px-2.5 py-1.5 text-xs border border-stone-300 rounded-md"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => handleAddPhoto(selectedAlbumIdx)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-dashed border-stone-300 text-xs font-medium text-stone-700 hover:bg-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.addPhoto}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'decorate' && (
            <div className="space-y-5">
              {/* Day / Night + Weather */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-white border border-stone-200 rounded-lg">
                <div>
                  <span className="text-xs font-medium text-stone-700 block mb-2">
                    Lighting Mode
                  </span>
                  <div className="flex gap-2">
                    {(['day', 'night'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDraft({ ...draft, timeOfDay: m })}
                        className={`flex-1 py-2 text-xs font-medium rounded-md border cursor-pointer ${
                          draft.timeOfDay === m
                            ? 'bg-[#c83b5c] text-white border-[#c83b5c]'
                            : 'bg-stone-50 text-stone-700 border-stone-200'
                        }`}
                      >
                        {m === 'day' ? t.dayMode : t.nightMode}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-medium text-stone-700 block mb-2">
                    {t.weatherLabel}
                  </span>
                  <select
                    value={draft.weatherEffect}
                    onChange={(e) =>
                      setDraft({ ...draft, weatherEffect: e.target.value as WeatherEffect })
                    }
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-md bg-white"
                  >
                    <option value="none">None</option>
                    <option value="petals">Falling Rose Petals</option>
                    <option value="snow">Soft Snow</option>
                    <option value="fireflies">Golden Fireflies</option>
                  </select>
                </div>
              </div>

              {/* Placeable Items Catalog */}
              <div className="p-4 bg-white border border-stone-200 rounded-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium text-stone-700">{t.placeItemHint}</p>
                  <input
                    type="text"
                    value={neonText}
                    onChange={(e) => setNeonText(e.target.value)}
                    placeholder="Heart Neon Sign Text"
                    className="px-2.5 py-1 text-xs border border-stone-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {DECOR_CATALOG.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => handlePlaceDecor(item.type)}
                      className="px-2.5 py-2 rounded-md border border-stone-200 bg-[#faf7f1] hover:bg-[#fcecef] hover:border-[#e6b3c0] text-xs font-medium text-stone-800 transition-colors cursor-pointer"
                    >
                      + {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Placed Items List */}
              <div className="space-y-2">
                {draft.decorItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className="px-4 py-2.5 bg-white border border-stone-200 rounded-md flex items-center justify-between gap-3"
                  >
                    <div className="text-xs">
                      <span className="font-semibold text-stone-800 capitalize">
                        {item.type.replace('_', ' ')}
                      </span>
                      <span className="text-stone-400 mx-2">·</span>
                      <span className="text-stone-500">
                        {item.roomId} ({item.x.toFixed(1)}, {item.z.toFixed(1)})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...draft.decorItems];
                          next[idx] = {
                            ...next[idx],
                            rotationY: next[idx].rotationY + Math.PI / 4,
                          };
                          setDraft({ ...draft, decorItems: next });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-stone-100 hover:bg-stone-200 rounded cursor-pointer"
                      >
                        <RotateCw className="w-3 h-3" />
                        {t.rotateItem}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            decorItems: draft.decorItems.filter((d) => d.id !== item.id),
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        {t.deleteItem}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'letter' && (
            <div className="space-y-4">
              <div className="p-4 bg-white border border-stone-200 rounded-lg space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-stone-700">Anniversary Date</span>
                  <input
                    type="date"
                    value={draft.anniversaryDate}
                    onChange={(e) =>
                      setDraft({ ...draft, anniversaryDate: e.target.value })
                    }
                    className="px-3 py-1.5 text-sm border border-stone-300 rounded-md"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-stone-700">Love Letter Title</span>
                  <input
                    type="text"
                    value={draft.loveLetterTitle}
                    onChange={(e) =>
                      setDraft({ ...draft, loveLetterTitle: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-sm border border-stone-300 rounded-md"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-stone-700">Love Letter Text</span>
                  <textarea
                    rows={5}
                    value={draft.loveLetterBody}
                    onChange={(e) =>
                      setDraft({ ...draft, loveLetterBody: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-md"
                  />
                </label>
              </div>

              <div className="p-4 bg-white border border-stone-200 rounded-lg space-y-3">
                <span className="text-xs font-medium text-stone-700 block">
                  {t.memoryJar} Notes
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newJarNote}
                    onChange={(e) => setNewJarNote(e.target.value)}
                    placeholder="Add a short sweet memory note..."
                    className="flex-1 px-3 py-1.5 text-xs border border-stone-300 rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newJarNote.trim()) return;
                      setDraft({
                        ...draft,
                        memoryJarNotes: [...draft.memoryJarNotes, newJarNote.trim()],
                      });
                      setNewJarNote('');
                    }}
                    className="px-4 py-1.5 bg-[#c83b5c] text-white text-xs font-medium rounded-md cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {draft.memoryJarNotes.map((note, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 px-3 py-1.5 bg-stone-50 rounded text-xs text-stone-700"
                    >
                      <span className="truncate">{note}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            memoryJarNotes: draft.memoryJarNotes.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-stone-400 hover:text-rose-600 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'music' && (
            <div className="space-y-4">
              <div className="p-4 bg-white border border-stone-200 rounded-lg space-y-3">
                <p className="text-xs text-stone-600">{t.youtubeHint}</p>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer">
                    <Music className="w-3.5 h-3.5" />
                    {t.uploadMp3}
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={handleUploadMp3}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2 pt-2">
                  <input
                    type="text"
                    value={ytTitle}
                    onChange={(e) => setYtTitle(e.target.value)}
                    placeholder="Song Title"
                    className="px-3 py-1.5 text-xs border border-stone-300 rounded-md"
                  />
                  <input
                    type="text"
                    value={ytUrl}
                    onChange={(e) => setYtUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className="px-3 py-1.5 text-xs border border-stone-300 rounded-md"
                  />
                  <button
                    type="button"
                    onClick={handleAddYouTube}
                    className="px-4 py-1.5 bg-[#c83b5c] text-white text-xs font-medium rounded-md cursor-pointer"
                  >
                    + Add YouTube
                  </button>
                </div>
              </div>

              <div className="p-4 bg-white border border-stone-200 rounded-lg space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-stone-700">{t.yesMomentSong}</span>
                  <select
                    value={draft.yesSongId}
                    onChange={(e) => setDraft({ ...draft, yesSongId: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-md bg-white"
                  >
                    {draft.tracks.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.title} ({tr.source})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="space-y-1.5">
                  {draft.tracks.map((tr) => (
                    <div
                      key={tr.id}
                      className="flex items-center justify-between px-3 py-2 bg-stone-50 rounded text-xs"
                    >
                      <div>
                        <span className="font-medium text-stone-900">{tr.title}</span>
                        <span className="text-stone-400 mx-1.5">·</span>
                        <span className="text-stone-500">{tr.artist}</span>
                      </div>
                      {tr.source !== 'builtin' && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              tracks: draft.tracks.filter((x) => x.id !== tr.id),
                            })
                          }
                          className="text-stone-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'story' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-white border border-stone-200 rounded-lg">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-stone-700">Museum Title</span>
                  <input
                    type="text"
                    value={draft.museumTitle}
                    onChange={(e) => setDraft({ ...draft, museumTitle: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-stone-300 rounded-md"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-stone-700">Your Name</span>
                  <input
                    type="text"
                    value={draft.senderName}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        senderName: e.target.value,
                        kissPrompt: `${e.target.value || 'Partner'} wants to kiss you`,
                      })
                    }
                    className="w-full px-3 py-1.5 text-sm border border-stone-300 rounded-md"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-stone-700">Partner Name</span>
                  <input
                    type="text"
                    value={draft.recipientName}
                    onChange={(e) => setDraft({ ...draft, recipientName: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-stone-300 rounded-md"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-stone-700">Speech Bubble</span>
                  <input
                    type="text"
                    value={draft.speechBubble}
                    onChange={(e) => setDraft({ ...draft, speechBubble: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-stone-300 rounded-md"
                  />
                </label>
                <label className="block space-y-1 sm:col-span-2">
                  <span className="text-xs font-medium text-stone-700">Proposal Question</span>
                  <input
                    type="text"
                    value={draft.proposalQuestion}
                    onChange={(e) => setDraft({ ...draft, proposalQuestion: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-stone-300 rounded-md"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-stone-700">Accepted Message</span>
                  <input
                    type="text"
                    value={draft.acceptedMessage}
                    onChange={(e) => setDraft({ ...draft, acceptedMessage: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-stone-300 rounded-md"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-stone-700">Kiss Prompt</span>
                  <input
                    type="text"
                    value={draft.kissPrompt}
                    onChange={(e) => setDraft({ ...draft, kissPrompt: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-stone-300 rounded-md"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-white border border-stone-200 rounded-lg space-y-2.5">
                  <h3 className="text-xs font-semibold text-stone-900">
                    {draft.senderName} Colors
                  </h3>
                  {(
                    [
                      ['hairColor', 'Hair'],
                      ['topColor', 'Sweater'],
                      ['sleeveColor', 'Sleeves'],
                      ['pantsColor', 'Pants'],
                    ] as const
                  ).map(([f, lbl]) => (
                    <label key={f} className="flex items-center justify-between text-xs">
                      <span>{lbl}</span>
                      <input
                        type="color"
                        value={draft.senderStyle[f]}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            senderStyle: { ...draft.senderStyle, [f]: e.target.value },
                          })
                        }
                        className="w-9 h-6 cursor-pointer rounded border border-stone-300"
                      />
                    </label>
                  ))}
                </div>

                <div className="p-4 bg-white border border-stone-200 rounded-lg space-y-2.5">
                  <h3 className="text-xs font-semibold text-stone-900">
                    {draft.recipientName} Colors
                  </h3>
                  {(
                    [
                      ['hairColor', 'Hair'],
                      ['topColor', 'Top'],
                      ['pantsColor', 'Pants'],
                    ] as const
                  ).map(([f, lbl]) => (
                    <label key={f} className="flex items-center justify-between text-xs">
                      <span>{lbl}</span>
                      <input
                        type="color"
                        value={draft.recipientStyle[f]}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            recipientStyle: {
                              ...draft.recipientStyle,
                              [f]: e.target.value,
                              ...(f === 'topColor' ? { sleeveColor: e.target.value } : {}),
                            },
                          })
                        }
                        className="w-9 h-6 cursor-pointer rounded border border-stone-300"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {shareNote && (
            <p className="text-xs text-stone-700 bg-white border border-stone-200 px-3 py-2 rounded-md">
              {shareNote}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#e8dcc8] bg-white flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t.resetDefaults}
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-stone-300 text-stone-800 hover:bg-stone-50 rounded-md cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? t.copied : t.copyGiftLink}
            </button>
            <button
              type="button"
              onClick={handleSaveAndPreview}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-[#c83b5c] text-white hover:bg-[#b22f4f] rounded-md cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" />
              {t.saveAndPreview}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
