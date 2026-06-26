import { useState, useRef, useCallback } from 'react';
import type { VideoIdea } from '../../types';
import LimitationBanner from '../LimitationBanner';

interface BrowserToolsProps {
  videoObjectUrl: string | null;
  idea: VideoIdea;
  thumbnailDataUrl: string | null;
  onThumbnailCapture: (dataUrl: string, titles: string[]) => void;
  onContinue: () => void;
}

type Platform = 'instagram' | 'tiktok' | 'youtube' | 'facebook';
const PLATFORMS: { id: Platform; label: string; ratio: string; w: number; h: number }[] = [
  { id: 'instagram', label: 'Instagram Reels', ratio: '9:16', w: 9, h: 16 },
  { id: 'tiktok',    label: 'TikTok',          ratio: '9:16', w: 9, h: 16 },
  { id: 'youtube',   label: 'YouTube Shorts',  ratio: '9:16', w: 9, h: 16 },
  { id: 'facebook',  label: 'Facebook Reels',  ratio: '9:16', w: 9, h: 16 },
];

function PlatformFrame({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative bg-black overflow-hidden" style={{ width: 90, height: 160 }}>
        {children}
        {/* Safe area guides */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[10%] left-0 right-0 h-px bg-white/20" />
          <div className="absolute bottom-[15%] left-0 right-0 h-px bg-white/20" />
          <div className="absolute left-[5%] top-0 bottom-0 w-px bg-white/20" />
          <div className="absolute right-[5%] top-0 bottom-0 w-px bg-white/20" />
          {/* Platform UI chrome hint */}
          <div className="absolute bottom-[5%] left-[10%] right-[10%] h-3 bg-white/10 rounded" />
        </div>
      </div>
      <span className="text-xs text-gray-500">{label}</span>
    </div>
  );
}

export default function BrowserTools({
  videoObjectUrl,
  idea,
  thumbnailDataUrl,
  onThumbnailCapture,
  onContinue,
}: BrowserToolsProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeTab, setActiveTab] = useState<'preview' | 'thumbnail'>('preview');
  const [capturedFrame, setCapturedFrame] = useState<string | null>(thumbnailDataUrl);
  const [thumbnailTitles, setThumbnailTitles] = useState<string[]>([]);
  const [loadingTitles, setLoadingTitles] = useState(false);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(100);
  const [duration, setDuration] = useState(0);

  const captureCurrentFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      setCapturedFrame(dataUrl);
    }
  }, []);

  const downloadThumbnail = () => {
    if (!capturedFrame) return;
    const a = document.createElement('a');
    a.href = capturedFrame;
    a.download = `thumbnail-${Date.now()}.jpg`;
    a.click();
  };

  const generateTitles = async () => {
    if (!capturedFrame) return;
    setLoadingTitles(true);
    try {
      const base64 = capturedFrame.replace(/^data:image\/\w+;base64,/, '');
      const res = await fetch('/api/generate-thumbnail-title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ frameBase64: base64, topic: idea.topic }),
      });
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json();
      setThumbnailTitles(data.titles ?? []);
      onThumbnailCapture(capturedFrame, data.titles ?? []);
    } catch (e) {
      console.error('Thumbnail title gen failed:', e);
    } finally {
      setLoadingTitles(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Browser Tools</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Preview & Thumbnail</h2>
      </div>

      <LimitationBanner title="Browser-only preview — no actual video editing">
        These are visual preview tools only. No actual video editing or export is performed in the browser.
        Actual trimming, re-encoding, or compositing requires server-side tools (FFmpeg, etc.) which are not
        included in this free build.
      </LimitationBanner>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-0">
          {[
            { id: 'preview' as const, label: 'Platform Previews' },
            { id: 'thumbnail' as const, label: 'Thumbnail Generator' },
          ].map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`text-xs px-4 py-2.5 font-medium border-b-2 transition-colors ${
                activeTab === tab.id ? 'border-black text-black' : 'border-transparent text-gray-400 hover:text-black'
              }`}>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Platform preview tab */}
      {activeTab === 'preview' && (
        <div className="space-y-5">
          <p className="text-sm text-gray-600">
            See how your video fits each platform frame. Safe area guidelines are shown as light grid lines.
            <em className="text-gray-400 ml-1">Preview only — no export.</em>
          </p>

          {/* Trim controls (visual only) */}
          {videoObjectUrl && (
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-widest font-medium text-gray-400">Trim preview (visual only)</p>
              <div className="flex gap-3 items-center text-xs text-gray-600">
                <label className="flex items-center gap-2">
                  Start:
                  <input type="range" min={0} max={100} value={trimStart}
                    onChange={(e) => setTrimStart(Number(e.target.value))}
                    className="w-24" />
                  <span className="font-mono w-8">{trimStart}%</span>
                </label>
                <label className="flex items-center gap-2">
                  End:
                  <input type="range" min={0} max={100} value={trimEnd}
                    onChange={(e) => setTrimEnd(Number(e.target.value))}
                    className="w-24" />
                  <span className="font-mono w-8">{trimEnd}%</span>
                </label>
              </div>
              <p className="text-xs text-gray-400 italic">
                Trim slider is a visual preview guide only. To actually trim, use a free tool like CapCut or DaVinci Resolve.
              </p>
            </div>
          )}

          {/* Platform frames */}
          <div className="flex flex-wrap gap-6 justify-center sm:justify-start">
            {PLATFORMS.map((platform) => (
              <PlatformFrame key={platform.id} label={platform.label}>
                {videoObjectUrl ? (
                  <video
                    src={videoObjectUrl}
                    muted
                    loop
                    autoPlay
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <span className="text-gray-600 text-xs">No video</span>
                  </div>
                )}
              </PlatformFrame>
            ))}
          </div>

          <p className="text-xs text-gray-400">
            Dashed lines represent safe area margins — keep text and key visuals inside them.
          </p>
        </div>
      )}

      {/* Thumbnail tab */}
      {activeTab === 'thumbnail' && (
        <div className="space-y-5">
          <p className="text-sm text-gray-600">
            Scrub to any point in your video and capture a frame as a thumbnail. Then generate AI title suggestions.
          </p>

          {/* Hidden canvas */}
          <canvas ref={canvasRef} className="hidden" />

          {videoObjectUrl ? (
            <div className="space-y-3">
              <video
                ref={videoRef}
                src={videoObjectUrl}
                controls
                className="w-full max-h-48 bg-black object-contain border border-gray-200"
                onLoadedMetadata={(e) => setDuration((e.target as HTMLVideoElement).duration)}
              />
              <button
                onClick={captureCurrentFrame}
                className="w-full border border-black text-black text-sm font-medium py-2.5 hover:bg-black hover:text-white transition-colors"
              >
                Capture current frame as thumbnail
              </button>
            </div>
          ) : (
            <div className="border border-dashed border-gray-200 py-8 text-center text-xs text-gray-400">
              Upload a video first to use the thumbnail generator
            </div>
          )}

          {capturedFrame && (
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-widest font-medium text-gray-400">Captured Thumbnail</p>
              <img src={capturedFrame} alt="Captured thumbnail" className="w-full max-h-48 object-cover border border-gray-200" />
              <div className="flex gap-2">
                <button
                  onClick={downloadThumbnail}
                  className="flex-1 border border-gray-300 text-xs text-gray-600 py-2 font-medium hover:border-black hover:text-black transition-colors"
                >
                  ↓ Download thumbnail
                </button>
                <button
                  onClick={generateTitles}
                  disabled={loadingTitles}
                  className="flex-1 bg-black text-white text-xs font-medium py-2 hover:bg-gray-900 disabled:opacity-40 transition-colors"
                >
                  {loadingTitles ? 'Generating…' : 'Generate title suggestions'}
                </button>
              </div>

              {thumbnailTitles.length > 0 && (
                <div className="border border-gray-200 p-3 space-y-2">
                  <p className="text-xs uppercase tracking-widest font-medium text-black">AI Title Suggestions</p>
                  {thumbnailTitles.map((title, i) => (
                    <div key={i} className="flex items-center justify-between gap-2 text-sm border border-gray-100 px-3 py-2">
                      <span className="text-black">{title}</span>
                      <button
                        onClick={() => navigator.clipboard.writeText(title)}
                        className="text-xs text-gray-400 hover:text-black flex-shrink-0"
                      >
                        Copy
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Continue */}
      <div className="border-t border-gray-100 pt-4">
        <button
          onClick={onContinue}
          className="w-full bg-black text-white text-sm font-medium py-3 hover:bg-gray-900 transition-colors"
        >
          Continue to captions →
        </button>
      </div>
    </div>
  );
}
