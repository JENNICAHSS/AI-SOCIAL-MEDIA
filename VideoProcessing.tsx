import { useState, useRef } from 'react';
import type { VideoMetadata, VideoReview, VideoIdea } from '../../types';
import LimitationBanner from '../LimitationBanner';

interface VideoProcessingProps {
  idea: VideoIdea;
  videoFile: File | null;
  videoObjectUrl: string | null;
  videoMetadata: VideoMetadata | null;
  videoReview: VideoReview | null;
  onVideoUpload: (file: File, metadata: VideoMetadata) => void;
  onReviewComplete: (review: VideoReview) => void;
  onContinue: () => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function ScoreCircle({ score, label }: { score: number; label: string }) {
  const color = score >= 85 ? 'text-black' : score >= 70 ? 'text-gray-600' : 'text-gray-400';
  return (
    <div className="text-center">
      <div className={`text-2xl font-mono font-bold ${color}`}>{score}</div>
      <div className="text-xs text-gray-500 mt-0.5 leading-tight">{label}</div>
    </div>
  );
}

export default function VideoProcessing({
  idea,
  videoFile,
  videoObjectUrl,
  videoMetadata,
  videoReview,
  onVideoUpload,
  onReviewComplete,
  onContinue,
}: VideoProcessingProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loadingReview, setLoadingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [thumbDataUrl, setThumbDataUrl] = useState<string | null>(null);

  const extractMetadata = (file: File, videoEl: HTMLVideoElement): VideoMetadata => {
    const w = videoEl.videoWidth;
    const h = videoEl.videoHeight;
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const g = gcd(w, h);
    const orientation: VideoMetadata['orientation'] =
      w > h ? 'landscape' : w < h ? 'portrait' : 'square';
    const estimatedBitrate = h > 0 && videoEl.duration > 0
      ? Math.round((file.size * 8) / videoEl.duration / 1000) // kbps
      : undefined;

    return {
      filename: file.name,
      sizeBytes: file.size,
      durationSeconds: videoEl.duration,
      width: w,
      height: h,
      aspectRatio: `${w / g}:${h / g}`,
      orientation,
      ...(estimatedBitrate ? { estimatedBitrate } : {}),
    };
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('video/')) return;

    const video = document.createElement('video');
    video.preload = 'metadata';
    const url = URL.createObjectURL(file);
    video.src = url;

    video.onloadedmetadata = () => {
      const metadata = extractMetadata(file, video);
      onVideoUpload(file, metadata);
      // Capture a thumbnail frame at 1 second
      video.currentTime = Math.min(1, video.duration / 2);
    };

    video.onseeked = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          setThumbDataUrl(canvas.toDataURL('image/jpeg', 0.8));
        }
      }
      URL.revokeObjectURL(url);
    };
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const runAIReview = async () => {
    if (!thumbDataUrl) {
      setReviewError('No video frame available. Make sure the video has loaded.');
      return;
    }
    setLoadingReview(true);
    setReviewError(null);
    try {
      // Strip data URI prefix to get raw base64
      const base64 = thumbDataUrl.replace(/^data:image\/\w+;base64,/, '');
      const res = await fetch('/api/review-video-frame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          frameBase64: base64,
          topic: idea.topic,
          hook: idea.hook,
          script_outline: idea.script_outline,
        }),
      });
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json();
      onReviewComplete(data);
    } catch (e) {
      setReviewError(e instanceof Error ? e.message : 'AI review failed');
    } finally {
      setLoadingReview(false);
    }
  };

  const orientationLabel: Record<VideoMetadata['orientation'], string> = {
    portrait: '↕ Portrait (9:16)',
    landscape: '↔ Landscape (16:9)',
    square: '⬛ Square (1:1)',
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Step — Video Upload & Review</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Upload your video clip</h2>
        <p className="text-sm text-gray-500 mt-1">
          After generating your video in Google Flow / Google Vids, upload it here.
          The file stays in browser memory — it is never sent to any server.
        </p>
      </div>

      {/* Hidden canvas for frame extraction */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Upload area */}
      {!videoObjectUrl ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed transition-colors cursor-pointer text-center py-12 ${
            dragOver ? 'border-black bg-gray-50' : 'border-gray-200 hover:border-gray-400'
          }`}
        >
          <svg className="mx-auto w-8 h-8 text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.069A1 1 0 0121 8.82V15.18a1 1 0 01-1.447.89L15 14m0 0V10m0 4l-6 3V7l6 3z" />
          </svg>
          <p className="text-sm text-gray-500">
            <span className="font-medium text-black">Click or drag</span> your video here
          </p>
          <p className="text-xs text-gray-400 mt-1">MP4, MOV, WEBM — from Google Flow / Vids</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Video preview */}
          <div className="border border-gray-200 bg-black">
            <video
              ref={videoRef}
              src={videoObjectUrl}
              controls
              className="w-full max-h-64 object-contain"
              aria-label="Video preview"
            />
          </div>

          {/* Metadata */}
          {videoMetadata && (
            <div className="border border-gray-200 divide-y divide-gray-100">
              <div className="px-4 py-2.5 bg-gray-50">
                <p className="text-xs uppercase tracking-widest font-medium text-black">Video Details</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
                {[
                  ['File', videoMetadata.filename.length > 20 ? videoMetadata.filename.slice(0, 18) + '…' : videoMetadata.filename],
                  ['Size', formatSize(videoMetadata.sizeBytes)],
                  ['Duration', formatDuration(videoMetadata.durationSeconds)],
                  ['Resolution', `${videoMetadata.width}×${videoMetadata.height}`],
                ].map(([label, value]) => (
                  <div key={label} className="px-4 py-3">
                    <p className="text-xs text-gray-400">{label}</p>
                    <p className="text-sm font-medium text-black mt-0.5">{value}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
                <div className="px-4 py-3">
                  <p className="text-xs text-gray-400">Aspect ratio</p>
                  <p className="text-sm font-medium text-black mt-0.5">{videoMetadata.aspectRatio}</p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-xs text-gray-400">Orientation</p>
                  <p className="text-sm font-medium text-black mt-0.5">{orientationLabel[videoMetadata.orientation]}</p>
                </div>
                {videoMetadata.estimatedBitrate && (
                  <div className="px-4 py-3">
                    <p className="text-xs text-gray-400">Est. bitrate</p>
                    <p className="text-sm font-medium text-black mt-0.5">
                      {videoMetadata.estimatedBitrate} kbps
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Thumbnail preview */}
          {thumbDataUrl && (
            <div>
              <p className="text-xs uppercase tracking-widest text-gray-400 font-medium mb-2">Extracted Frame</p>
              <img
                src={thumbDataUrl}
                alt="Video thumbnail"
                className="h-24 object-cover border border-gray-200"
              />
            </div>
          )}

          {/* Change video */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="text-xs text-gray-400 underline hover:text-black"
          >
            Change video
          </button>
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
          e.target.value = '';
        }}
      />

      {/* AI Video Review */}
      {videoFile && (
        <div className="space-y-4">
          <div className="border-t border-gray-100 pt-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-black">AI Video Review</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Gemini analyses a captured frame and scores the video against your idea.
              </p>
            </div>
            <button
              onClick={runAIReview}
              disabled={loadingReview || !thumbDataUrl}
              className="flex-shrink-0 bg-black text-white text-xs font-medium px-4 py-2 hover:bg-gray-900 disabled:opacity-40 transition-colors"
            >
              {loadingReview ? 'Reviewing…' : 'Review with AI'}
            </button>
          </div>

          <LimitationBanner>
            Gemini analyses a single extracted frame plus the idea description — not the full video.
            This is the maximum possible without a paid video analysis API.
          </LimitationBanner>

          {reviewError && (
            <p className="text-xs text-red-600 border border-red-200 px-3 py-2">{reviewError}</p>
          )}

          {videoReview && (
            <div className="border border-gray-200 space-y-4 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-widest font-semibold text-black">Review Scores</p>
                <span className={`text-xs font-medium px-2 py-0.5 ${
                  videoReview.recommend_posting ? 'bg-black text-white' : 'border border-gray-400 text-gray-600'
                }`}>
                  {videoReview.recommend_posting ? '✓ Recommended to post' : 'Changes suggested'}
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                <ScoreCircle score={videoReview.scores.hook_match}       label="Hook Match" />
                <ScoreCircle score={videoReview.scores.story_match}      label="Story Match" />
                <ScoreCircle score={videoReview.scores.visual_appeal}    label="Visual Appeal" />
                <ScoreCircle score={videoReview.scores.marketing_quality}label="Marketing" />
                <ScoreCircle score={videoReview.scores.viewer_retention} label="Retention" />
                <ScoreCircle score={videoReview.scores.overall}          label="Overall" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="font-semibold text-black mb-1">Strengths</p>
                  {videoReview.strengths.map((s, i) => <p key={i} className="text-gray-600">+ {s}</p>)}
                </div>
                <div>
                  <p className="font-semibold text-black mb-1">Suggestions</p>
                  {videoReview.suggestions.map((s, i) => <p key={i} className="text-gray-600">→ {s}</p>)}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Continue */}
      <div className="border-t border-gray-100 pt-4">
        <button
          onClick={onContinue}
          disabled={!videoFile}
          className="w-full bg-black text-white text-sm font-medium py-3 hover:bg-gray-900 disabled:opacity-40 transition-colors"
        >
          Continue to captions & SEO →
        </button>
        {!videoFile && (
          <p className="text-xs text-gray-400 text-center mt-1">Upload a video to continue</p>
        )}
      </div>
    </div>
  );
}
