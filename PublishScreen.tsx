import { useState } from 'react';
import type { VideoIdea, Captions, ScheduledItem } from '../types';
import LimitationBanner from './LimitationBanner';

interface PublishScreenProps {
  idea: VideoIdea;
  captions: Captions;
  niche: string;
  videoFile: File | null;
  videoObjectUrl: string | null;
  onSchedule: (item: Omit<ScheduledItem, 'id' | 'createdAt'>) => void;
  onViewSchedule: () => void;
  onStartOver: () => void;
}

const PLATFORMS: { key: keyof Captions; label: string; icon: string; color: string }[] = [
  { key: 'instagram',     label: 'Instagram',       icon: '📸', color: 'border-gray-200' },
  { key: 'tiktok',        label: 'TikTok',          icon: '🎵', color: 'border-gray-200' },
  { key: 'youtube_shorts',label: 'YouTube Shorts',  icon: '▶',  color: 'border-gray-200' },
  { key: 'facebook',      label: 'Facebook',        icon: '👍', color: 'border-gray-200' },
];

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const handle = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      onClick={handle}
      className={`text-xs px-3 py-1.5 border font-medium transition-colors flex items-center gap-1 ${
        copied ? 'border-black bg-black text-white' : 'border-gray-300 hover:border-black text-gray-600'
      }`}
    >
      {copied ? '✓ Copied' : label}
    </button>
  );
}

export default function PublishScreen({
  idea,
  captions,
  niche,
  videoFile,
  videoObjectUrl,
  onSchedule,
  onViewSchedule,
  onStartOver,
}: PublishScreenProps) {
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [scheduled, setScheduled] = useState(false);

  const handleDownloadVideo = () => {
    if (!videoObjectUrl || !videoFile) return;
    const a = document.createElement('a');
    a.href = videoObjectUrl;
    a.download = videoFile.name;
    a.click();
  };

  const handleSchedule = () => {
    if (!scheduleDate || !scheduleTime) return;
    const scheduledFor = new Date(`${scheduleDate}T${scheduleTime}`).toISOString();
    onSchedule({
      scheduledFor,
      topic: idea.topic,
      niche,
      captions,
      videoFilename: videoFile?.name ?? null,
      posted: false,
    });
    setScheduled(true);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Step 05 — Publish</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Ready to post</h2>
        <p className="text-sm text-gray-500 mt-1">
          Copy each caption and download your video. Then post manually on each platform.
        </p>
      </div>

      {/* Platform-level posting note */}
      <LimitationBanner title="Auto-publishing is not available on most platforms" variant="warning">
        Posting via API to Instagram, TikTok, and Facebook requires passing through each platform's developer app review process. Meta's review alone typically takes 4–8 weeks, and there's no way to bypass it for free. This app gives you the caption and video ready to copy so manual posting is one-click-easy.
      </LimitationBanner>

      {/* Video download */}
      <div className="border border-gray-200">
        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
          <span className="text-xs uppercase tracking-widest font-medium text-black">Your video clip</span>
          {videoFile && (
            <button
              onClick={handleDownloadVideo}
              className="text-xs border border-gray-300 hover:border-black px-3 py-1.5 font-medium transition-colors flex items-center gap-1.5"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download video
            </button>
          )}
        </div>
        {videoObjectUrl ? (
          <video src={videoObjectUrl} controls className="w-full max-h-48 bg-black object-contain" />
        ) : (
          <div className="py-6 text-center text-xs text-gray-400 bg-gray-50">No video uploaded</div>
        )}
      </div>

      {/* Per-platform caption + copy */}
      <div className="space-y-3">
        <p className="text-xs uppercase tracking-widest font-medium text-gray-400">Captions — one click to copy</p>
        {PLATFORMS.map(({ key, label, icon }) => (
          <div key={key} className="border border-gray-200">
            <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <span className="text-sm">{icon}</span>
                <span className="text-xs uppercase tracking-widest font-semibold text-black">{label}</span>
              </div>
              <div className="flex items-center gap-2">
                <CopyButton text={captions[key]} label="Copy caption" />
                {videoFile && (
                  <button
                    onClick={handleDownloadVideo}
                    className="text-xs border border-gray-300 hover:border-black px-3 py-1.5 font-medium transition-colors"
                  >
                    ↓ Video
                  </button>
                )}
              </div>
            </div>
            <p className="px-4 py-3 text-xs text-gray-700 leading-relaxed whitespace-pre-line">
              {captions[key]}
            </p>
          </div>
        ))}
      </div>

      {/* ── YouTube scaffold ── */}
      {/* -----------------------------------------------------------------------
          YOUTUBE API SCAFFOLD — NOT FUNCTIONAL OUT OF THE BOX
          
          To make this work, you'd need to:
          1. Create a Google Cloud project at console.cloud.google.com
          2. Enable the YouTube Data API v3
          3. Configure an OAuth 2.0 consent screen (can stay in "testing" mode for personal use)
          4. Add your own CLIENT_ID to the server env
          5. Implement the OAuth flow in server.ts (exchange code → access_token)
          6. POST to https://www.googleapis.com/upload/youtube/v3/videos with the video file
          
          YouTube has the most approachable developer setup of all four platforms
          (no formal app review required for basic upload in testing mode).
          -----------------------------------------------------------------------*/}
      <div className="border border-dashed border-gray-300 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-sm">▶</span>
          <p className="text-xs uppercase tracking-widest font-semibold text-gray-600">
            YouTube upload — scaffold (not wired up)
          </p>
        </div>
        <LimitationBanner>
          This button is a placeholder. To enable YouTube upload you'd need to add your own Google Cloud
          project + OAuth credentials. See the code comment in{' '}
          <code className="bg-gray-100 px-1 text-xs">PublishScreen.tsx</code> for the exact steps.
          YouTube is the most approachable platform to connect — no formal app review required for personal use in testing mode.
        </LimitationBanner>
        <button
          disabled
          className="w-full border border-dashed border-gray-300 text-gray-400 text-sm py-2.5 cursor-not-allowed flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          Connect YouTube (requires your own Google Cloud project + OAuth credentials)
        </button>
      </div>

      {/* Schedule for later */}
      <div className="border border-gray-200 p-5 space-y-4">
        <div>
          <p className="text-xs uppercase tracking-widest font-medium text-black">Schedule for later</p>
          <p className="text-xs text-gray-500 mt-1">
            Pick a date and time to add this to your personal posting checklist. This is a browser-local reminder — not automatic posting.
          </p>
        </div>

        {!scheduled ? (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs text-gray-500 mb-1">Date</label>
                <input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full border border-gray-200 focus:border-black outline-none px-3 py-2 text-sm"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs text-gray-500 mb-1">Time</label>
                <input
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  className="w-full border border-gray-200 focus:border-black outline-none px-3 py-2 text-sm"
                />
              </div>
            </div>
            <button
              onClick={handleSchedule}
              disabled={!scheduleDate || !scheduleTime}
              className="w-full border border-black text-black text-sm font-medium py-2.5 hover:bg-black hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Add to schedule →
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <p className="text-sm text-black">
              ✓ Added to schedule for {scheduleDate} at {scheduleTime}
            </p>
            <button
              onClick={onViewSchedule}
              className="text-xs underline hover:text-gray-500 transition-colors"
            >
              View schedule
            </button>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="flex gap-3 pt-2">
        <button
          onClick={onViewSchedule}
          className="flex-1 border border-gray-300 text-gray-600 text-sm font-medium py-2.5 hover:border-black hover:text-black transition-colors"
        >
          View schedule
        </button>
        <button
          onClick={onStartOver}
          className="flex-1 bg-black text-white text-sm font-medium py-2.5 hover:bg-gray-900 transition-colors"
        >
          Create another video
        </button>
      </div>
    </div>
  );
}
