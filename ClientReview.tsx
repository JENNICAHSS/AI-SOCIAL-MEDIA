import { useState } from 'react';
import type { VideoIdea, Captions } from '../../types';

interface ClientReviewProps {
  idea: VideoIdea;
  captions: Captions | null;
  niche: string;
  videoFilename: string | null;
  thumbnailDataUrl: string | null;
  onBack: () => void;
}

function buildHTML(idea: VideoIdea, captions: Captions | null, niche: string, videoFilename: string | null): string {
  const c = captions ?? { instagram: '', tiktok: '', youtube_shorts: '', facebook: '' };
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Client Review — ${idea.topic}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, sans-serif; max-width: 640px; margin: 40px auto; padding: 0 24px; color: #111; line-height: 1.6; }
    h1 { font-size: 22px; font-weight: 700; margin-bottom: 4px; }
    .meta { color: #666; font-size: 13px; margin-bottom: 32px; }
    h2 { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: #888; border-bottom: 1px solid #eee; padding-bottom: 6px; margin-top: 28px; }
    p { font-size: 14px; margin: 8px 0; white-space: pre-line; }
    .caption { background: #f9f9f9; border-left: 3px solid #111; padding: 12px 16px; margin-top: 8px; font-size: 13px; }
    .note { background: #111; color: #fff; padding: 16px 20px; margin-top: 40px; }
    .note h3 { margin: 0 0 8px; font-size: 14px; }
    .note p { font-size: 13px; color: #ccc; margin: 0; }
    .feedback { border: 2px dashed #ccc; padding: 16px; margin-top: 24px; }
    .feedback h3 { margin: 0 0 8px; font-size: 14px; }
    .feedback p { font-size: 13px; color: #666; }
    .blank { min-height: 60px; border-bottom: 1px dashed #ddd; margin-top: 8px; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <h1>${idea.topic}</h1>
  <p class="meta">Content review package · Niche: ${niche}${videoFilename ? ' · Video: ' + videoFilename : ''}</p>

  <h2>Hook</h2>
  <p>"${idea.hook}"</p>

  <h2>Script Outline</h2>
  <p>${idea.script_outline}</p>

  <h2>Target Length</h2>
  <p>${idea.target_length_seconds} seconds</p>

  <h2>Instagram Caption</h2>
  <div class="caption">${c.instagram}</div>

  <h2>TikTok Caption</h2>
  <div class="caption">${c.tiktok}</div>

  <h2>YouTube Shorts Caption</h2>
  <div class="caption">${c.youtube_shorts}</div>

  <h2>Facebook Caption</h2>
  <div class="caption">${c.facebook}</div>

  <div class="feedback">
    <h3>Client: Please review and add your feedback below</h3>
    <p>To approve: reply with "APPROVED"<br>
    To request changes: describe what to change</p>
    <div class="blank"></div>
  </div>

  <div class="note">
    <h3>Instructions for approval</h3>
    <p>Review all captions and the script outline above. Reply to the sender with your feedback or approval. This file is for review purposes only.</p>
  </div>
</body>
</html>`;
}

export default function ClientReview({
  idea, captions, niche, videoFilename, thumbnailDataUrl, onBack,
}: ClientReviewProps) {
  const [copiedHTML, setCopiedHTML] = useState(false);
  const [copiedJSON, setCopiedJSON] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const html = buildHTML(idea, captions, niche, videoFilename);

  const exportJSON = {
    topic: idea.topic, hook: idea.hook, script_outline: idea.script_outline,
    target_length_seconds: idea.target_length_seconds, niche, videoFilename,
    captions, review_instructions: 'Please review and reply with APPROVED or change requests.',
    exported_at: new Date().toISOString(),
  };

  const summaryText = `📋 CONTENT REVIEW REQUEST

Topic: ${idea.topic}
Hook: ${idea.hook}
Script: ${idea.script_outline}
Length: ${idea.target_length_seconds}s

INSTAGRAM:
${captions?.instagram ?? ''}

TIKTOK:
${captions?.tiktok ?? ''}

YOUTUBE SHORTS:
${captions?.youtube_shorts ?? ''}

FACEBOOK:
${captions?.facebook ?? ''}

Please reply with feedback or APPROVED. Thank you!`;

  const downloadHTML = () => {
    const blob = new Blob([html], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `review-${Date.now()}.html`;
    a.click();
  };

  const downloadJSON = () => {
    const blob = new Blob([JSON.stringify(exportJSON, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `review-${Date.now()}.json`;
    a.click();
  };

  const handleCopyHTML = async () => {
    await navigator.clipboard.writeText(html);
    setCopiedHTML(true);
    setTimeout(() => setCopiedHTML(false), 1800);
  };

  const handleCopyJSON = async () => {
    await navigator.clipboard.writeText(JSON.stringify(exportJSON, null, 2));
    setCopiedJSON(true);
    setTimeout(() => setCopiedJSON(false), 1800);
  };

  const handleCopySummary = async () => {
    await navigator.clipboard.writeText(summaryText);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Client Review</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Share review package</h2>
      </div>

      {/* Prominent honest limitation */}
      <div className="border-l-2 border-black bg-gray-50 px-4 py-4">
        <p className="text-xs uppercase tracking-widest font-semibold text-black mb-2">
          Free Manual Client Review Workflow
        </p>
        <p className="text-sm text-gray-700 leading-relaxed">
          This is a 100% free manual workflow. Download or copy the review package below and send it to your
          client by email or WhatsApp yourself. No email API, WhatsApp API, or paid service is used.
          When the client replies, paste their feedback in the "Import Feedback" tab.
        </p>
      </div>

      {/* Export buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button onClick={downloadHTML}
          className="flex flex-col items-center gap-1.5 border border-gray-200 p-3 hover:border-black transition-colors text-xs font-medium text-gray-700 hover:text-black">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
          Download HTML
        </button>
        <button onClick={downloadJSON}
          className="flex flex-col items-center gap-1.5 border border-gray-200 p-3 hover:border-black transition-colors text-xs font-medium text-gray-700 hover:text-black">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Download JSON
        </button>
        <button onClick={handleCopySummary}
          className={`flex flex-col items-center gap-1.5 border p-3 transition-colors text-xs font-medium ${
            copiedSummary ? 'border-black bg-black text-white' : 'border-gray-200 text-gray-700 hover:border-black hover:text-black'
          }`}>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          {copiedSummary ? '✓ Copied' : 'Copy summary'}
        </button>
        <button onClick={() => window.print()}
          className="flex flex-col items-center gap-1.5 border border-gray-200 p-3 hover:border-black transition-colors text-xs font-medium text-gray-700 hover:text-black">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Print / PDF
        </button>
      </div>

      <p className="text-xs text-gray-400 text-center">
        Send the HTML/JSON file by email · Copy the summary for WhatsApp · Print as PDF for in-person review
      </p>

      {/* HTML preview */}
      <div className="border border-gray-200">
        <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-100">
          <span className="text-xs uppercase tracking-widest text-gray-400 font-medium">HTML Preview</span>
          <button onClick={handleCopyHTML}
            className={`text-xs px-3 py-1 border font-medium transition-colors ${
              copiedHTML ? 'border-black bg-black text-white' : 'border-gray-300 text-gray-600 hover:border-black'
            }`}>
            {copiedHTML ? '✓ Copied' : 'Copy HTML'}
          </button>
        </div>
        <pre className="text-xs font-mono p-4 text-gray-500 overflow-x-auto max-h-48 leading-relaxed whitespace-pre-wrap break-all">
          {html.slice(0, 1200)}…
        </pre>
      </div>

      <button onClick={onBack}
        className="w-full border border-gray-300 text-gray-600 text-sm font-medium py-2.5 hover:border-black hover:text-black transition-colors">
        ← Back to review
      </button>
    </div>
  );
}
