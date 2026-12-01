import React, { useState } from 'react';
import { Check, Copy, Database } from 'lucide-react';

const SCHEMA_SNIPPET = `-- Run in Supabase SQL Editor
create table if not exists public.settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  caption text not null default '',
  date date not null,
  image_path text not null,
  created_at timestamptz not null default now()
);

insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;`;

export const SetupNotice: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SCHEMA_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="mx-auto max-w-3xl my-10 p-6 sm:p-8 bg-[#FBF9F4] border border-[#DFD7C8] rounded-md space-y-5 shadow-xs">
      <div className="flex items-start gap-3">
        <Database className="w-5 h-5 text-[#D14468] mt-1 shrink-0" aria-hidden="true" />
        <div>
          <h2 className="font-serif-display text-2xl font-semibold text-[#181617]">
            Connect Your Supabase Project
          </h2>
          <p className="mt-1 text-sm text-[#5B534B] leading-relaxed">
            Configure <code className="px-1.5 py-0.5 bg-[#EFEAE1] rounded text-xs">VITE_SUPABASE_URL</code> and{' '}
            <code className="px-1.5 py-0.5 bg-[#EFEAE1] rounded text-xs">VITE_SUPABASE_ANON_KEY</code> in your environment variables, then run the schema in{' '}
            <code className="px-1.5 py-0.5 bg-[#EFEAE1] rounded text-xs">supabase/schema.sql</code>.
          </p>
        </div>
      </div>

      <div className="relative bg-[#181718] text-[#FAF6EF] p-4 rounded-sm overflow-x-auto text-xs font-mono leading-relaxed">
        <button
          type="button"
          onClick={handleCopy}
          className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-sans inline-flex items-center gap-1.5 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy SQL'}</span>
        </button>
        <pre className="pr-24">{SCHEMA_SNIPPET}</pre>
      </div>
    </div>
  );
};
