import { useState } from 'react';
import type { VideoIdea, Captions, SEOContent } from '../../types';

interface SEOGeneratorProps {
  idea: VideoIdea;
  captions: Captions | null;
  seoContent: SEOContent | null;
  onSEOGenerated: (seo: SEOContent) => void;
  onContinue: () => void;
}

function CopyField({ label, value }: { label: string; value: string | string[] }) {
  const [copied, setCopied] = useState(false);
  const text = Array.isArray(value) ? value.join(' ') : value;
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="border border-gray-200">
      <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-100">
        <span className="text-xs uppercase tracking-widest font-medium text-gray-400">{label}</span>
        <button
          onClick={copy}
          className={`text-xs px-2.5 py-1 border font-medium transition-colors ${
            copied ? 'border-black bg-black text-white' : 'border-gray-300 hover:border-black text-gray-600'
          }`}
        >
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <div className="px-4 py-3">
        {Array.isArray(value) ? (
          <div className="flex flex-wrap gap-1">
            {value.map((v, i) => (
              <span key={i} className="text-xs bg-gray-100 px-2 py-0.5 text-gray-700">{v}</span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-line">{value}</p>
        )}
      </div>
    </div>
  );
}

export default function SEOGenerator({
  idea, captions, seoContent, onSEOGenerated, onContinue,
}: SEOGeneratorProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/generate-seo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea, captions }),
      });
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json();
      onSEOGenerated(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'SEO generation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">SEO Package</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Search & Discovery Optimisation</h2>
      </div>

      <div className="flex items-start justify-between gap-4">
        <p className="text-sm text-gray-600">
          Generate titles, descriptions, keywords, hashtags, alt text, and meta descriptions optimised for search and discovery.
        </p>
        <button
          onClick={generate}
          disabled={loading}
          className="flex-shrink-0 bg-black text-white text-sm font-medium px-5 py-2.5 hover:bg-gray-900 disabled:opacity-40 transition-colors"
        >
          {loading ? 'Generating…' : seoContent ? 'Regenerate' : 'Generate SEO package'}
        </button>
      </div>

      {error && (
        <p className="text-xs border border-gray-300 px-3 py-2 text-gray-700">{error}</p>
      )}

      {seoContent && (
        <div className="space-y-3">
          <CopyField label="Suggested Filename"       value={seoContent.filename_suggestion} />
          <CopyField label="YouTube Title"            value={seoContent.youtube_title} />
          <CopyField label="YouTube Description"      value={seoContent.youtube_description} />
          <CopyField label="Search Keywords"          value={seoContent.search_keywords} />
          <CopyField label="Hashtags"                 value={seoContent.hashtags} />
          <CopyField label="Alt Text"                 value={seoContent.alt_text} />
          <CopyField label="Meta Description"         value={seoContent.meta_description} />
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
