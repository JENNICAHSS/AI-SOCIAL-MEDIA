import { useState, useRef } from 'react';
import type { VideoIdea } from '../types';
import LimitationBanner from './LimitationBanner';

interface VeoSectionProps {
  veoPrompt: string;
  idea: VideoIdea;
  videoFile: File | null;
  videoObjectUrl: string | null;
  loading: boolean;
  onVideoUpload: (file: File) => void;
  onGenerateCaptions: () => void;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      onClick={handleCopy}
      className="text-xs border border-gray-300 hover:border-black px-3 py-1.5 transition-colors flex items-center gap-1.5 font-medium"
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
          Copy prompt
        </>
      )}
    </button>
  );
}

export default function VeoSection({
  veoPrompt,
  idea,
  videoFile,
  videoObjectUrl,
  loading,
  onVideoUpload,
  onGenerateCaptions,
}: VeoSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = (file: File) => {
    if (file.type.startsWith('video/')) {
      onVideoUpload(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-8">
      {/* ─── VEO PROMPT ─── */}
      <section className="space-y-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Step 02 — Veo prompt</p>
          <h2 className="text-xl font-bold tracking-tight mt-1">Paste this into Google Vids</h2>
        </div>

        {/* Honest limitation — shown prominently, not buried */}
        <LimitationBanner title="Manual step required" variant="warning">
          There is no free, automatable Veo API. Copy this prompt and paste it into{' '}
          <a href="https://vids.new" target="_blank" rel="noopener noreferrer" className="underline font-medium">
            Google Vids (vids.new)
          </a>{' '}
          or{' '}
          <a href="https://labs.google/flow" target="_blank" rel="noopener noreferrer" className="underline font-medium">
            Google Flow
          </a>{' '}
          using your own free Google account. Download the clip when done, then upload it below.
        </LimitationBanner>

        {/* Prompt box */}
        <div className="border border-gray-200">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2 bg-gray-50">
            <span className="text-xs uppercase tracking-widest text-gray-400 font-medium">Veo prompt</span>
            <CopyButton text={veoPrompt} />
          </div>
          <pre className="text-xs font-mono leading-relaxed p-4 text-gray-800 whitespace-pre-wrap break-words overflow-x-auto bg-white">
            {veoPrompt}
          </pre>
        </div>

        {/* External links */}
        <div className="flex flex-wrap gap-2">
          <a
            href="https://vids.new"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs border border-black px-4 py-2 font-medium hover:bg-black hover:text-white transition-colors"
          >
            Open Google Vids
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
          <a
            href="https://labs.google/flow"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs border border-gray-300 px-4 py-2 font-medium hover:border-black transition-colors text-gray-700"
          >
            Open Google Flow
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        </div>
      </section>

      {/* Divider */}
      <hr className="border-gray-100" />

      {/* ─── VIDEO UPLOAD ─── */}
      <section className="space-y-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Step 02b — Upload your clip</p>
          <h2 className="text-xl font-bold tracking-tight mt-1">
            {videoFile ? 'Clip uploaded ✓' : 'Upload the video you created'}
          </h2>
          {!videoFile && (
            <p className="mt-1 text-sm text-gray-500">
              After generating and downloading your clip from Google Vids / Flow, upload it here.
              The file stays in your browser — it's never sent to any server.
            </p>
          )}
        </div>

        {/* Drop zone / preview */}
        {!videoObjectUrl ? (
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed transition-colors cursor-pointer ${
              dragOver ? 'border-black bg-gray-50' : 'border-gray-200 hover:border-gray-400'
            }`}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="py-10 px-6 text-center">
              <svg
                className="mx-auto w-8 h-8 text-gray-300 mb-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.069A1 1 0 0121 8.82V15.18a1 1 0 01-1.447.89L15 14m0 0V10m0 4l-6 3V7l6 3z" />
              </svg>
              <p className="text-sm text-gray-500">
                <span className="font-medium text-black">Click to choose</span> or drag your video here
              </p>
              <p className="text-xs text-gray-400 mt-1">MP4, MOV, WEBM — any video file from Google Vids / Flow</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* HTML5 video preview — file stays in browser memory */}
            <div className="border border-gray-200 bg-black">
              <video
                src={videoObjectUrl}
                controls
                className="w-full max-h-64 object-contain"
                aria-label="Uploaded video preview"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span className="truncate max-w-xs">{videoFile?.name}</span>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-shrink-0 underline hover:text-black ml-4"
              >
                Change video
              </button>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />

        {/* Generate captions CTA */}
        <div className="pt-2 space-y-2">
          <button
            onClick={onGenerateCaptions}
            disabled={!videoFile || loading}
            className="w-full bg-black text-white text-sm font-medium py-3 hover:bg-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Generating captions…
              </>
            ) : (
              <>
                Generate captions for all platforms
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </>
            )}
          </button>
          {!videoFile && (
            <p className="text-xs text-gray-400 text-center">
              Upload your video first to enable caption generation
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
