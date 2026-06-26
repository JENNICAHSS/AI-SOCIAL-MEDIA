import { useState } from 'react';
import type { VideoIdea, Captions, YouTubeMetadata } from '../../types';
import LimitationBanner from '../LimitationBanner';

interface YouTubeSpecialistProps {
  idea: VideoIdea;
  captions: Captions | null;
  niche: string;
  youtubeMetadata: YouTubeMetadata | null;
  onMetadataGenerated: (meta: YouTubeMetadata) => void;
  onContinue: () => void;
}

function CopyField({ label, value, mono = false }: { label: string; value: string | string[]; mono?: boolean }) {
  const [copied, setCopied] = useState(false);
  const text = Array.isArray(value) ? value.join(', ') : value;
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="border border-gray-200">
      <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-100">
        <span className="text-xs uppercase tracking-widest font-medium text-gray-400">{label}</span>
        <button onClick={copy} className={`text-xs px-2.5 py-1 border font-medium transition-colors ${copied ? 'bg-black border-black text-white' : 'border-gray-300 text-gray-500 hover:border-black hover:text-black'}`}>
          {copied ? '✓' : 'Copy'}
        </button>
      </div>
      <div className="px-4 py-3">
        {Array.isArray(value) ? (
          <div className="flex flex-wrap gap-1.5">
            {value.map((v, i) => (
              <span key={i} className="text-xs bg-gray-100 border border-gray-200 px-2 py-0.5 text-gray-700">{v}</span>
            ))}
          </div>
        ) : (
          <p className={`text-sm text-gray-800 leading-relaxed whitespace-pre-line ${mono ? 'font-mono text-xs' : ''}`}>{value}</p>
        )}
      </div>
    </div>
  );
}

function PrivacyBadge({ privacy }: { privacy: string }) {
  const styles: Record<string, string> = {
    public: 'bg-black text-white',
    private: 'border border-gray-300 text-gray-600',
    unlisted: 'border border-gray-400 text-gray-700',
  };
  return <span className={`text-xs px-2.5 py-1 font-medium capitalize ${styles[privacy] ?? ''}`}>{privacy}</span>;
}

export default function YouTubeSpecialist({ idea, captions, niche, youtubeMetadata, onMetadataGenerated, onContinue }: YouTubeSpecialistProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/generate-youtube-metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea, captions, niche }),
      });
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json() as YouTubeMetadata;
      onMetadataGenerated(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate YouTube metadata');
    } finally {
      setLoading(false);
    }
  };

  const meta = youtubeMetadata;
  const titleLen = meta?.title?.length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">YouTube Specialist</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">YouTube Shorts Package</h2>
        <p className="text-sm text-gray-500 mt-1">
          I'll generate your complete YouTube upload package: title, description, tags, hashtags, pinned comment, CTA, category, and optimal publish time.
        </p>
      </div>

      {error && (
        <div className="border border-black bg-black text-white text-xs px-4 py-2 flex justify-between">
          <span>{error}</span><button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      <button
        onClick={generate}
        disabled={loading}
        className="w-full bg-black text-white text-sm font-medium py-3 hover:bg-gray-900 disabled:opacity-40 transition-colors flex items-center justify-center gap-2"
      >
        {loading ? (
          <><span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Preparing YouTube package…</>
        ) : meta ? 'Regenerate package' : 'Generate YouTube package →'}
      </button>

      {meta && (
        <div className="space-y-4">
          {/* Quick metrics */}
          <div className="grid grid-cols-3 border border-gray-200 divide-x divide-gray-100">
            <div className="px-4 py-3">
              <p className="text-xs text-gray-400">Title length</p>
              <p className={`text-lg font-mono font-bold mt-0.5 ${titleLen > 70 ? 'text-red-500' : 'text-black'}`}>{titleLen}</p>
              <p className="text-xs text-gray-400">/ 70 chars</p>
            </div>
            <div className="px-4 py-3">
              <p className="text-xs text-gray-400">Tags</p>
              <p className="text-lg font-mono font-bold text-black mt-0.5">{meta.tags.length}</p>
            </div>
            <div className="px-4 py-3">
              <p className="text-xs text-gray-400">Privacy</p>
              <div className="mt-1"><PrivacyBadge privacy={meta.privacy} /></div>
            </div>
          </div>

          {/* Title — with character warning */}
          <div>
            <CopyField label="YouTube Title" value={meta.title} />
            {titleLen > 70 && (
              <p className="text-xs text-gray-500 mt-1 border-l-2 border-gray-400 pl-2">
                Title is {titleLen - 70} characters over the recommended 70. Consider shortening.
              </p>
            )}
          </div>

          <CopyField label="Description" value={meta.description} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CopyField label="Tags" value={meta.tags} />
            <CopyField label="Hashtags" value={meta.hashtags} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CopyField label="Thumbnail Text" value={meta.thumbnailTitle} />
            <CopyField label="CTA" value={meta.cta} />
          </div>

          <CopyField label="Pinned Comment" value={meta.pinnedComment} />

          {/* Publish time recommendation */}
          <div className="border border-gray-200">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
              <p className="text-xs uppercase tracking-widest font-semibold text-black">Suggested Publish Time</p>
            </div>
            <div className="px-4 py-3 space-y-2">
              <p className="text-base font-semibold text-black">
                {new Date(meta.suggestedPublishTime).toLocaleString(undefined, {
                  weekday: 'short', month: 'short', day: 'numeric',
                  hour: '2-digit', minute: '2-digit',
                })}
              </p>
              <p className="text-xs text-gray-500 leading-relaxed">{meta.publishTimeReasoning}</p>
            </div>
          </div>

          {/* Category */}
          <div className="flex items-center gap-3 text-xs text-gray-500 border border-gray-100 px-4 py-2.5">
            <span className="text-gray-400">Category:</span>
            <span className="font-medium text-black">{meta.category}</span>
            <span className="text-gray-300">·</span>
            <span className="text-gray-400">Category ID:</span>
            <span className="font-mono text-black">{meta.categoryId}</span>
          </div>
        </div>
      )}

      <div className="border-t border-gray-100 pt-4">
        <button
          onClick={onContinue}
          className="w-full bg-black text-white text-sm font-medium py-3 hover:bg-gray-900 transition-colors"
        >
          Continue to review →
        </button>
      </div>
    </div>
  );
}
