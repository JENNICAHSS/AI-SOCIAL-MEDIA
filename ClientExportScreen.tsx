import { useState } from 'react';
import type { VideoIdea, Captions } from '../types';
import LimitationBanner from './LimitationBanner';

interface ClientExportProps {
  idea: VideoIdea;
  captions: Captions;
  niche: string;
  onBack: () => void;
}

function buildClientHTML(idea: VideoIdea, captions: Captions, niche: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Content Review — ${idea.topic}</title>
  <style>
    body { font-family: sans-serif; max-width: 600px; margin: 40px auto; padding: 0 20px; color: #111; }
    h1 { font-size: 20px; margin-bottom: 4px; }
    .meta { color: #666; font-size: 13px; margin-bottom: 32px; }
    h2 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #666; border-bottom: 1px solid #eee; padding-bottom: 6px; margin-top: 24px; }
    p { font-size: 14px; line-height: 1.6; white-space: pre-line; }
    .caption { background: #f9f9f9; padding: 12px; margin-top: 8px; font-size: 13px; line-height: 1.6; }
    .note { border-left: 3px solid #111; padding: 8px 12px; background: #f5f5f5; font-size: 13px; margin-top: 32px; }
  </style>
</head>
<body>
  <h1>${idea.topic}</h1>
  <p class="meta">Content review — Niche: ${niche} · ${idea.target_length_seconds}s video</p>

  <h2>Hook</h2>
  <p>"${idea.hook}"</p>

  <h2>Script outline</h2>
  <p>${idea.script_outline}</p>

  <h2>Instagram caption</h2>
  <div class="caption">${captions.instagram}</div>

  <h2>TikTok caption</h2>
  <div class="caption">${captions.tiktok}</div>

  <h2>YouTube Shorts caption</h2>
  <div class="caption">${captions.youtube_shorts}</div>

  <h2>Facebook caption</h2>
  <div class="caption">${captions.facebook}</div>

  <div class="note">
    <strong>Please review and share your feedback.</strong> Let me know if you'd like any changes to the hook, script direction, or caption tone before we post.
  </div>
</body>
</html>`;
}

export default function ClientExportScreen({ idea, captions, niche, onBack }: ClientExportProps) {
  const [copied, setCopied] = useState(false);
  const html = buildClientHTML(idea, captions, niche);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(html);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `autoreel-review-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Client review</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Shareable summary</h2>
      </div>

      <LimitationBanner title="Manual send — no email API">
        There is no free email-sending API built in. Copy the HTML below (or download the file) and paste it into your email client. The summary is read-only and includes all captions plus the script outline.
      </LimitationBanner>

      {/* Preview */}
      <div className="border border-gray-200">
        <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-100">
          <span className="text-xs uppercase tracking-widest text-gray-400 font-medium">HTML summary</span>
          <div className="flex gap-2">
            <button
              onClick={handleCopy}
              className={`text-xs px-3 py-1.5 border transition-colors font-medium ${
                copied
                  ? 'border-black bg-black text-white'
                  : 'border-gray-300 hover:border-black text-gray-600'
              }`}
            >
              {copied ? 'Copied!' : 'Copy HTML'}
            </button>
            <button
              onClick={handleDownload}
              className="text-xs px-3 py-1.5 border border-gray-300 hover:border-black transition-colors font-medium text-gray-600"
            >
              Download .html
            </button>
          </div>
        </div>
        <pre className="text-xs font-mono p-4 text-gray-600 overflow-x-auto max-h-64 bg-white whitespace-pre-wrap break-all leading-relaxed">
          {html}
        </pre>
      </div>

      <button
        onClick={onBack}
        className="w-full border border-gray-300 text-gray-600 text-sm font-medium py-2.5 hover:border-black hover:text-black transition-colors"
      >
        ← Back to review
      </button>
    </div>
  );
}
