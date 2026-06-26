import { useState } from 'react';
import type { Captions } from '../types';

interface CaptionCardProps {
  platform: string;
  icon: string;
  caption: string;
}

function CaptionCard({ platform, icon, caption }: CaptionCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(caption);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="border border-gray-200 flex flex-col">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100 bg-gray-50">
        <div className="flex items-center gap-2">
          <span className="text-sm" role="img" aria-label={platform}>{icon}</span>
          <span className="text-xs uppercase tracking-widest font-semibold text-black">
            {platform}
          </span>
        </div>
        <button
          onClick={handleCopy}
          className={`text-xs flex items-center gap-1.5 px-3 py-1.5 border transition-colors font-medium ${
            copied
              ? 'border-black bg-black text-white'
              : 'border-gray-300 hover:border-black text-gray-600 hover:text-black'
          }`}
        >
          {copied ? (
            <>
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Copied
            </>
          ) : (
            <>
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Copy
            </>
          )}
        </button>
      </div>
      <div className="px-4 py-4 flex-1">
        <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-line">{caption}</p>
      </div>
    </div>
  );
}

interface CaptionCardsProps {
  captions: Captions;
  onReview: () => void;
}

const PLATFORMS = [
  { key: 'instagram' as keyof Captions, label: 'Instagram', icon: '📸' },
  { key: 'tiktok' as keyof Captions, label: 'TikTok', icon: '🎵' },
  { key: 'youtube_shorts' as keyof Captions, label: 'YouTube Shorts', icon: '▶' },
  { key: 'facebook' as keyof Captions, label: 'Facebook', icon: '👍' },
];

export default function CaptionCards({ captions, onReview }: CaptionCardsProps) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Step 03 — Captions</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Platform captions</h2>
        <p className="text-sm text-gray-500 mt-1">
          Each caption is tailored to the platform's tone and format. Copy individually or review the full package below.
        </p>
      </div>

      <div className="space-y-4">
        {PLATFORMS.map(({ key, label, icon }) => (
          <CaptionCard
            key={key}
            platform={label}
            icon={icon}
            caption={captions[key] ?? '(No caption generated — check server response shape)'}
          />
        ))}
      </div>

      <div className="pt-2">
        <button
          onClick={onReview}
          className="w-full bg-black text-white text-sm font-medium py-3 hover:bg-gray-900 transition-colors flex items-center justify-center gap-2"
        >
          Review &amp; approve full package
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </button>
      </div>
    </div>
  );
}
