import React, { useEffect, useRef, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import {
  AlertCircle,
  Check,
  ImagePlus,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  createMemory,
  deleteMemory,
  formatExhibitionDate,
  getMemoryPhotoUrl,
  isSupabaseConfigured,
  removePhotoFromBucket,
  saveMuseumSettings,
  supabase,
  updateMemory,
  uploadPhotoToBucket,
} from '../lib/supabase';
import { MemoryRecord, MuseumSettings } from '../types/museum';
import { SetupNotice } from './SetupNotice';

interface AdminPageProps {
  session: Session | null;
  authLoading: boolean;
  settings: MuseumSettings;
  memories: MemoryRecord[];
  onDataChanged: () => Promise<void>;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  session,
  authLoading,
  settings,
  memories,
  onDataChanged,
}) => {
  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Settings form state
  const [coupleNames, setCoupleNames] = useState(settings.couple_names);
  const [intro, setIntro] = useState(settings.intro);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Memory add/edit form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingOriginalPath, setEditingOriginalPath] = useState<string>('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [caption, setCaption] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string>('');
  const [memoryBusy, setMemoryBusy] = useState(false);
  const [memoryStatus, setMemoryStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Inline delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setCoupleNames(settings.couple_names);
    setIntro(settings.intro);
  }, [settings.couple_names, settings.intro]);

  useEffect(() => {
    if (!photoFile) return;
    const objUrl = URL.createObjectURL(photoFile);
    setPhotoPreviewUrl(objUrl);
    return () => {
      URL.revokeObjectURL(objUrl);
    };
  }, [photoFile]);

  if (!isSupabaseConfigured || !supabase) {
    return (
      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        <SetupNotice />
      </main>
    );
  }

  if (authLoading) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#D14468]" />
        <p className="mt-3 text-sm text-[#6E655B]">Verifying curator session...</p>
      </main>
    );
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoginBusy(true);
    setLoginError(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setLoginError(error.message);
      } else {
        setPassword('');
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoginBusy(false);
    }
  };

  // Show admin controls ONLY when logged in
  if (!session?.user) {
    return (
      <main className="mx-auto max-w-md px-4 py-12 sm:py-20">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="bg-[#FBF9F4] border-[5px] border-[#1F1D1C] rounded-sm p-6 sm:p-8 shadow-xl"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-[#7B7267]">
            <Lock className="w-3.5 h-3.5 text-[#D14468]" aria-hidden="true" />
            <span>Curator Access</span>
          </div>

          <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl font-semibold text-[#181617]">
            Museum Admin
          </h1>
          <p className="mt-1.5 text-sm text-[#5B534B]">
            Sign in with your Supabase curator account to manage photographs and exhibition notes.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-medium text-[#4A433C] mb-1.5"
              >
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="curator@example.com"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border border-[#D8CFC0] bg-white text-sm text-[#181617] focus:outline-none focus:border-[#D14468]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-[#4A433C] mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border border-[#D8CFC0] bg-white text-sm text-[#181617] focus:outline-none focus:border-[#D14468]"
              />
            </div>

            {loginError && (
              <div
                role="alert"
                className="p-3 rounded-md bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" aria-hidden="true" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-[#D14468] hover:bg-[#BC3658] disabled:opacity-60 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              {loginBusy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loginBusy ? 'Signing In...' : 'Sign In'}</span>
            </button>
          </form>
        </motion.section>
      </main>
    );
  }

  const resetMemoryForm = () => {
    setEditingId(null);
    setEditingOriginalPath('');
    setTitle('');
    setDate(new Date().toISOString().slice(0, 10));
    setCaption('');
    setPhotoFile(null);
    setPhotoPreviewUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleStartEdit = (mem: MemoryRecord) => {
    setEditingId(mem.id);
    setEditingOriginalPath(mem.image_path);
    setTitle(mem.title);
    setDate(mem.date);
    setCaption(mem.caption || '');
    setPhotoFile(null);
    setPhotoPreviewUrl(getMemoryPhotoUrl(mem.image_path));
    setMemoryStatus(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsBusy(true);
    setSettingsStatus(null);
    try {
      await saveMuseumSettings({
        couple_names: coupleNames,
        intro,
      });
      await onDataChanged();
      setSettingsStatus({ type: 'success', text: 'Exhibition settings saved.' });
    } catch (err) {
      setSettingsStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save settings.',
      });
    } finally {
      setSettingsBusy(false);
    }
  };

  const handleSaveMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemoryStatus(null);

    if (!title.trim()) {
      setMemoryStatus({ type: 'error', text: 'Please enter a title for this memory.' });
      return;
    }
    if (!date) {
      setMemoryStatus({ type: 'error', text: 'Please select a date.' });
      return;
    }
    if (!editingId && !photoFile) {
      setMemoryStatus({ type: 'error', text: 'Please select a photograph to upload.' });
      return;
    }

    setMemoryBusy(true);
    try {
      let nextImagePath = editingOriginalPath;

      if (photoFile) {
        nextImagePath = await uploadPhotoToBucket(photoFile);
      }

      if (editingId) {
        await updateMemory(editingId, {
          title,
          caption,
          date,
          image_path: nextImagePath,
        });
        if (photoFile && editingOriginalPath && editingOriginalPath !== nextImagePath) {
          await removePhotoFromBucket(editingOriginalPath);
        }
        setMemoryStatus({ type: 'success', text: 'Memory updated in collection.' });
      } else {
        await createMemory({
          title,
          caption,
          date,
          image_path: nextImagePath,
        });
        setMemoryStatus({ type: 'success', text: 'New photograph added to collection.' });
      }

      resetMemoryForm();
      await onDataChanged();
    } catch (err) {
      setMemoryStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save memory.',
      });
    } finally {
      setMemoryBusy(false);
    }
  };

  const handleConfirmDelete = async (mem: MemoryRecord) => {
    setDeletingId(mem.id);
    setMemoryStatus(null);
    try {
      await deleteMemory(mem.id, mem.image_path);
      if (editingId === mem.id) {
        resetMemoryForm();
      }
      setConfirmDeleteId(null);
      await onDataChanged();
      setMemoryStatus({ type: 'success', text: 'Memory removed from archive.' });
    } catch (err) {
      setMemoryStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete memory.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      {/* Matte Obsidian Curator Header Card */}
      <div className="bg-[#181718] text-[#FAF6EF] rounded-md px-6 py-6 sm:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shadow-sm">
        <div>
          <p className="text-xs text-[#BDB4A7]">
            Signed in as {session.user.email}
          </p>
          <h1 className="mt-1 font-serif-display text-3xl sm:text-4xl font-semibold text-white">
            Curator Studio
          </h1>
        </div>
        <p className="text-xs text-[#D8CFC0] tabular-nums">
          {memories.length} {memories.length === 1 ? 'Exhibit' : 'Exhibits'} in Supabase
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-8 items-start">
        {/* Left Column: Add / Edit Memory + Museum Settings */}
        <div className="space-y-8">
          {/* Add or Edit Memory Form */}
          <section className="bg-[#FBF9F4] border border-[#DFD7C8] rounded-md p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3 mb-5">
              <h2 className="font-serif-display text-2xl font-semibold text-[#181617]">
                {editingId ? 'Edit Exhibit' : 'Add New Exhibit'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetMemoryForm}
                  className="text-xs font-medium text-[#7B7267] hover:text-[#181617] underline underline-offset-4 cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSaveMemory} className="space-y-4">
              <div>
                <label
                  htmlFor="mem-title"
                  className="block text-xs font-medium text-[#4A433C] mb-1.5"
                >
                  Title
                </label>
                <input
                  id="mem-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Rainy Evening Walk"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border border-[#D8CFC0] bg-white text-sm text-[#181617] focus:outline-none focus:border-[#D14468]"
                />
              </div>

              <div>
                <label
                  htmlFor="mem-date"
                  className="block text-xs font-medium text-[#4A433C] mb-1.5"
                >
                  Date
                </label>
                <input
                  id="mem-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border border-[#D8CFC0] bg-white text-sm text-[#181617] tabular-nums focus:outline-none focus:border-[#D14468]"
                />
              </div>

              <div>
                <label
                  htmlFor="mem-caption"
                  className="block text-xs font-medium text-[#4A433C] mb-1.5"
                >
                  Caption
                </label>
                <textarea
                  id="mem-caption"
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write the story behind this moment..."
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#D8CFC0] bg-white text-sm text-[#181617] leading-relaxed focus:outline-none focus:border-[#D14468]"
                />
              </div>

              <div>
                <label
                  htmlFor="mem-photo"
                  className="block text-xs font-medium text-[#4A433C] mb-1.5"
                >
                  {editingId ? 'Replace Photograph (optional)' : 'Photograph'}
                </label>

                <div className="space-y-3">
                  {photoPreviewUrl && (
                    <div className="p-2.5 bg-[#181718] rounded-sm">
                      <img
                        src={photoPreviewUrl}
                        alt="Selected preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-48 object-cover border-4 border-[#FAF6EE]"
                      />
                    </div>
                  )}

                  <label
                    htmlFor="mem-photo"
                    className="min-h-[44px] px-4 py-2.5 rounded-md border border-dashed border-[#C7BCB0] bg-white hover:bg-[#F3EEE4] text-xs font-medium text-[#181617] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    {photoFile ? (
                      <>
                        <Upload className="w-4 h-4 text-[#D14468]" />
                        <span className="truncate max-w-[240px]">{photoFile.name}</span>
                      </>
                    ) : (
                      <>
                        <ImagePlus className="w-4 h-4 text-[#D14468]" />
                        <span>
                          {editingId ? 'Choose Replacement Photo' : 'Choose Photo to Upload'}
                        </span>
                      </>
                    )}
                    <input
                      ref={fileInputRef}
                      id="mem-photo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {memoryStatus && (
                <div
                  role="status"
                  className={`p-3 rounded-md border text-xs flex items-start gap-2 ${
                    memoryStatus.type === 'success'
                      ? 'bg-[#EEF2E6] border-[#BFC9AA] text-[#2F3B1F]'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {memoryStatus.type === 'success' ? (
                    <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#5D6B42]" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" aria-hidden="true" />
                  )}
                  <span>{memoryStatus.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={memoryBusy}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-[#D14468] hover:bg-[#BC3658] disabled:opacity-60 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                {memoryBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : editingId ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>
                  {memoryBusy
                    ? 'Saving to Supabase...'
                    : editingId
                      ? 'Save Changes'
                      : 'Add Memory'}
                </span>
              </button>
            </form>
          </section>

          {/* Museum Hero Settings Form */}
          <section className="bg-[#FBF9F4] border border-[#DFD7C8] rounded-md p-5 sm:p-7">
            <h2 className="font-serif-display text-2xl font-semibold text-[#181617] mb-1">
              Exhibition Settings
            </h2>
            <p className="text-xs text-[#6E655B] mb-5">
              Updates the couple names and introduction displayed in the public hero.
            </p>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label
                  htmlFor="setting-names"
                  className="block text-xs font-medium text-[#4A433C] mb-1.5"
                >
                  Couple Names
                </label>
                <input
                  id="setting-names"
                  type="text"
                  required
                  value={coupleNames}
                  onChange={(e) => setCoupleNames(e.target.value)}
                  placeholder="Theo & Luna"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border border-[#D8CFC0] bg-white text-sm text-[#181617] focus:outline-none focus:border-[#D14468]"
                />
              </div>

              <div>
                <label
                  htmlFor="setting-intro"
                  className="block text-xs font-medium text-[#4A433C] mb-1.5"
                >
                  Introduction
                </label>
                <textarea
                  id="setting-intro"
                  rows={3}
                  required
                  value={intro}
                  onChange={(e) => setIntro(e.target.value)}
                  placeholder="Write an introduction for your gallery..."
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#D8CFC0] bg-white text-sm text-[#181617] leading-relaxed focus:outline-none focus:border-[#D14468]"
                />
              </div>

              {settingsStatus && (
                <div
                  role="status"
                  className={`p-3 rounded-md border text-xs flex items-start gap-2 ${
                    settingsStatus.type === 'success'
                      ? 'bg-[#EEF2E6] border-[#BFC9AA] text-[#2F3B1F]'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {settingsStatus.type === 'success' ? (
                    <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#5D6B42]" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" aria-hidden="true" />
                  )}
                  <span>{settingsStatus.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={settingsBusy}
                className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#181718] hover:bg-[#2F2C2E] disabled:opacity-60 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {settingsBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{settingsBusy ? 'Saving...' : 'Save Settings'}</span>
              </button>
            </form>
          </section>
        </div>

        {/* Right Column: Curated Memories List */}
        <section className="bg-[#FBF9F4] border border-[#DFD7C8] rounded-md p-5 sm:p-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-2xl font-semibold text-[#181617]">
              Collection Catalog
            </h2>
            <span className="text-xs text-[#7B7267] tabular-nums">
              Sorted by Date
            </span>
          </div>

          {memories.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-[#D8CFC0] rounded-md bg-white">
              <p className="font-serif-display text-xl text-[#181617]">
                No exhibits cataloged yet
              </p>
              <p className="mt-1 text-xs text-[#6E655B]">
                Add your first photograph using the form.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EAE2D6]">
              {memories.map((mem, idx) => {
                const thumbUrl = getMemoryPhotoUrl(mem.image_path);
                const isConfirming = confirmDeleteId === mem.id;
                const isDeleting = deletingId === mem.id;

                return (
                  <li key={mem.id} className="py-4 first:pt-1 last:pb-1">
                    <div className="flex gap-4 items-start">
                      <div className="w-20 h-20 sm:w-24 sm:h-20 shrink-0 bg-[#181718] p-1 rounded-xs overflow-hidden">
                        {thumbUrl && (
                          <img
                            src={thumbUrl}
                            alt={mem.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover border border-[#FAF6EE]"
                          />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs text-[#7B7267] tabular-nums">
                          <span>Exhibit {String(idx + 1).padStart(2, '0')}</span>
                          <span aria-hidden="true">·</span>
                          <time dateTime={mem.date}>{formatExhibitionDate(mem.date)}</time>
                        </div>

                        <h3 className="mt-0.5 font-serif-display text-xl font-semibold text-[#181617] truncate">
                          {mem.title}
                        </h3>

                        {mem.caption && (
                          <p className="mt-0.5 text-xs text-[#5B534B] line-clamp-2">
                            {mem.caption}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(mem)}
                            className="min-h-[36px] px-3.5 py-1 rounded-full border border-[#D8CFC0] bg-white hover:bg-[#EFEAE1] text-xs font-medium text-[#181617] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          {!isConfirming ? (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(mem.id)}
                              className="min-h-[36px] px-3.5 py-1 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-medium text-rose-800 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleConfirmDelete(mem)}
                                className="min-h-[36px] px-3.5 py-1 rounded-full bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                              >
                                {isDeleting && <Loader2 className="w-3 h-3 animate-spin" />}
                                <span>{isDeleting ? 'Removing...' : 'Confirm Delete'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[36px] px-3 py-1 rounded-full border border-[#D8CFC0] bg-white text-xs text-[#5B534B] hover:text-[#181617] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
};
