import { useState } from 'react';
import type { VideoIdea, Captions } from '../types';
import LimitationBanner from './LimitationBanner';

interface ReviewScreenProps {
  idea: VideoIdea;
  captions: Captions;
  niche: string;
  videoObjectUrl: string | null;
  loading: boolean;
  onApprove: () => void;
  onRequestChanges: (feedback: string) => void;
  onSendToClient: () => void;
}

const PLATFORMS = [
  { key: 'instagram' as keyof Captions, label: 'Instagram' },
  { key: 'tiktok' as keyof Captions, label: 'TikTok' },
  { key: 'youtube_shorts' as keyof Captions, label: 'YouTube Shorts' },
  { key: 'facebook' as keyof Captions, label: 'Facebook' },
];

export default function ReviewScreen({
  idea,
  captions,
  niche,
  videoObjectUrl,
  loading,
  onApprove,
  onRequestChanges,
  onSendToClient,
}: ReviewScreenProps) {
  const [showChangesForm, setShowChangesForm] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [sendToClient, setSendToClient] = useState(false);

  const handleRequestChanges = () => {
    if (feedbackText.trim()) {
      onRequestChanges(feedbackText.trim());
      setFeedbackText('');
      setShowChangesForm(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Step 04 — Review</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Final content package</h2>
        <p className="text-sm text-gray-500 mt-1">
          Review everything before posting. Approve to move to the Publish screen, or request changes to regenerate with feedback.
        </p>
      </div>

      {/* Full summary */}
      <div className="border border-gray-200 divide-y divide-gray-100">
        {/* Topic + Hook */}
        <div className="px-5 py-4 space-y-3">
          <div>
            <p className="text-xs uppercase tracking-widest font-medium text-gray-400 mb-1">Topic</p>
            <p className="text-sm font-medium text-black">{idea.topic}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest font-medium text-gray-400 mb-1">Hook</p>
            <p className="text-sm text-gray-700 italic">"{idea.hook}"</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest font-medium text-gray-400 mb-1">Length</p>
            <p className="text-sm text-black font-mono font-semibold">{idea.target_length_seconds}s</p>
          </div>
        </div>

        {/* Video preview */}
        <div className="px-5 py-4">
          <p className="text-xs uppercase tracking-widest font-medium text-gray-400 mb-3">Video clip</p>
          {videoObjectUrl ? (
            <video
              src={videoObjectUrl}
              controls
              className="w-full max-h-52 bg-black object-contain border border-gray-100"
            />
          ) : (
            <div className="bg-gray-50 border border-dashed border-gray-200 py-6 text-center">
              <p className="text-xs text-gray-400">No video uploaded</p>
            </div>
          )}
        </div>

        {/* Captions */}
        <div className="px-5 py-4 space-y-4">
          <p className="text-xs uppercase tracking-widest font-medium text-gray-400">Captions</p>
          {PLATFORMS.map(({ key, label }) => (
            <div key={key}>
              <p className="text-xs font-semibold text-black mb-1">{label}</p>
              <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-line bg-gray-50 p-3">
                {captions[key]}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Send-to-client toggle */}
      <div className="border border-gray-200 px-5 py-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-black">Send to client for review</p>
            <p className="text-xs text-gray-500 mt-0.5">
              Generate a copyable HTML summary to email manually — no email API is wired in
            </p>
          </div>
          <button
            role="switch"
            aria-checked={sendToClient}
            onClick={() => setSendToClient(!sendToClient)}
            className={`flex-shrink-0 relative w-10 h-5 transition-colors border ${
              sendToClient ? 'bg-black border-black' : 'bg-white border-gray-300'
            }`}
          >
            <span
              className={`absolute top-0.5 w-4 h-4 bg-white border border-gray-300 transition-all ${
                sendToClient ? 'left-5 border-black' : 'left-0.5'
              } ${sendToClient ? 'bg-white' : ''}`}
            />
          </button>
        </div>

        {sendToClient && (
          <div className="mt-3">
            <LimitationBanner title="Manual send — no email API">
              Copy the text below and paste it into your email client. Nothing is sent automatically.
            </LimitationBanner>
            <button
              onClick={onSendToClient}
              className="mt-3 w-full border border-black text-black text-sm font-medium py-2.5 hover:bg-black hover:text-white transition-colors"
            >
              Generate client summary →
            </button>
          </div>
        )}
      </div>

      {/* Request changes */}
      <div className="space-y-3">
        {!showChangesForm ? (
          <button
            onClick={() => setShowChangesForm(true)}
            className="w-full border border-gray-300 text-gray-600 text-sm font-medium py-2.5 hover:border-black hover:text-black transition-colors"
          >
            Request changes
          </button>
        ) : (
          <div className="border border-gray-200 p-4 space-y-3">
            <p className="text-xs uppercase tracking-widest font-medium text-black">
              Describe what to change
            </p>
            <p className="text-xs text-gray-500">
              Your note is sent back to Gemini along with the original idea. Both the idea and captions will be regenerated.
            </p>
            <textarea
              rows={3}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="e.g. Make the hook more dramatic, or: add more hashtags"
              className="w-full border border-gray-200 focus:border-black outline-none px-3 py-2 text-sm resize-none"
            />
            <div className="flex gap-2">
              <button
                onClick={handleRequestChanges}
                disabled={!feedbackText.trim() || loading}
                className="flex-1 bg-black text-white text-sm font-medium py-2.5 hover:bg-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Regenerating…
                  </>
                ) : (
                  'Regenerate with feedback'
                )}
              </button>
              <button
                onClick={() => { setShowChangesForm(false); setFeedbackText(''); }}
                className="border border-gray-300 text-gray-500 text-sm px-4 hover:border-black hover:text-black transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Approve CTA */}
        {!sendToClient && (
          <button
            onClick={onApprove}
            disabled={loading}
            className="w-full bg-black text-white text-sm font-medium py-3 hover:bg-gray-900 disabled:opacity-40 transition-colors flex items-center justify-center gap-2"
          >
            Approve for posting
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
