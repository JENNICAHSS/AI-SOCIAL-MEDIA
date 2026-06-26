import { useState } from 'react';
import type { FeedbackEntry } from '../../types';

interface FeedbackImportProps {
  feedbackHistory: FeedbackEntry[];
  loading: boolean;
  onSaveOnly: (text: string) => void;
  onRegenerateCaptions: (text: string) => void;
  onRegenerateAll: (text: string) => void;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

const ACTION_LABELS: Record<NonNullable<FeedbackEntry['actionTaken']>, string> = {
  saved: 'Saved only',
  regenerate_captions: 'Captions regenerated',
  regenerate_all: 'Idea + captions regenerated',
};

export default function FeedbackImport({
  feedbackHistory,
  loading,
  onSaveOnly,
  onRegenerateCaptions,
  onRegenerateAll,
}: FeedbackImportProps) {
  const [text, setText] = useState('');
  const [source, setSource] = useState<'internal' | 'client'>('client');

  const canSubmit = text.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Intro */}
      <div className="border-l-2 border-gray-400 bg-gray-50 px-4 py-3 text-xs text-gray-600">
        <strong className="text-black">Free manual client review workflow.</strong> Download or copy the review package
        and send it to your client by email or WhatsApp yourself. When they reply with feedback, paste it here.
        No email API or paid service is used.
      </div>

      {/* Source toggle */}
      <div className="flex items-center gap-3">
        <p className="text-xs text-gray-500">Feedback source:</p>
        {(['client', 'internal'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setSource(s)}
            className={`text-xs px-3 py-1.5 border font-medium transition-colors capitalize ${
              source === s ? 'border-black bg-black text-white' : 'border-gray-300 text-gray-500 hover:border-black'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Paste area */}
      <textarea
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste client or internal feedback here…"
        className="w-full border border-gray-200 focus:border-black outline-none px-3 py-2 text-sm resize-none"
      />

      {/* Action buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => { onSaveOnly(text); setText(''); }}
          disabled={!canSubmit || loading}
          className="text-xs border border-gray-300 text-gray-600 px-4 py-2 font-medium hover:border-black hover:text-black disabled:opacity-40 transition-colors"
        >
          Save feedback only
        </button>
        <button
          onClick={() => { onRegenerateCaptions(text); setText(''); }}
          disabled={!canSubmit || loading}
          className="text-xs border border-gray-400 text-black px-4 py-2 font-medium hover:bg-gray-100 disabled:opacity-40 transition-colors"
        >
          {loading ? 'Regenerating…' : 'Regenerate captions with feedback'}
        </button>
        <button
          onClick={() => { onRegenerateAll(text); setText(''); }}
          disabled={!canSubmit || loading}
          className="text-xs bg-black text-white px-4 py-2 font-medium hover:bg-gray-900 disabled:opacity-40 transition-colors"
        >
          {loading ? 'Regenerating…' : 'Regenerate idea + captions with feedback'}
        </button>
      </div>

      {/* History */}
      {feedbackHistory.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest font-medium text-gray-400">
            Feedback History ({feedbackHistory.length})
          </p>
          <div className="divide-y divide-gray-100 border border-gray-200">
            {[...feedbackHistory].reverse().map((entry) => (
              <div key={entry.id} className="px-4 py-3">
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
                  <span className="capitalize font-medium text-black">{entry.source}</span>
                  <span>·</span>
                  <span>{formatDate(entry.date)}</span>
                  {entry.actionTaken && (
                    <>
                      <span>·</span>
                      <span className="text-gray-500">{ACTION_LABELS[entry.actionTaken]}</span>
                    </>
                  )}
                </div>
                <p className="text-sm text-gray-700 leading-relaxed">{entry.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
