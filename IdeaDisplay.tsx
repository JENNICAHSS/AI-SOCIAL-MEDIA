import type { VideoIdea } from '../types';

interface IdeaDisplayProps {
  idea: VideoIdea;
  niche: string;
  loading: boolean;
  onGenerateVeoPrompt: () => void;
}

function FieldBlock({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs uppercase tracking-widest font-medium text-gray-400">{label}</p>
      <p className="text-sm text-black leading-relaxed">{String(value)}</p>
    </div>
  );
}

export default function IdeaDisplay({
  idea,
  niche,
  loading,
  onGenerateVeoPrompt,
}: IdeaDisplayProps) {
  return (
    <div className="space-y-6">
      {/* Section label */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Step 01 — Video idea</p>
          <h2 className="text-xl font-bold tracking-tight mt-1">Your idea is ready</h2>
        </div>
        <span className="text-xs text-gray-400 hidden sm:block">Niche: {niche}</span>
      </div>

      {/* Idea card */}
      <div className="border border-gray-200 divide-y divide-gray-100">
        <div className="px-5 py-4">
          <p className="text-xs uppercase tracking-widest font-semibold text-black mb-3">Topic</p>
          <p className="text-base font-medium text-black leading-snug">{idea.topic}</p>
        </div>

        <div className="px-5 py-4">
          <p className="text-xs uppercase tracking-widest font-semibold text-black mb-3">Hook</p>
          <p className="text-sm text-black leading-relaxed italic">"{idea.hook}"</p>
        </div>

        <div className="px-5 py-4">
          <p className="text-xs uppercase tracking-widest font-semibold text-black mb-3">Script outline</p>
          <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{idea.script_outline}</p>
        </div>

        <div className="px-5 py-4 bg-gray-50 flex items-center gap-6">
          <div>
            <p className="text-xs uppercase tracking-widest font-medium text-gray-400 mb-0.5">Target length</p>
            <p className="text-2xl font-mono font-bold text-black">
              {idea.target_length_seconds}
              <span className="text-sm font-sans font-normal text-gray-500 ml-1">sec</span>
            </p>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed">
            Optimised for short-form platforms (Instagram Reels, TikTok, YouTube Shorts).
          </p>
        </div>
      </div>

      {/* Next action */}
      <div className="space-y-3">
        <button
          onClick={onGenerateVeoPrompt}
          disabled={loading}
          className="w-full bg-black text-white text-sm font-medium py-3 hover:bg-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Generating Veo prompt…
            </>
          ) : (
            <>
              Generate Veo prompt
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </>
          )}
        </button>
        <p className="text-xs text-gray-400 text-center">
          This generates a text prompt you'll paste into Google Vids or Google Flow
        </p>
      </div>
    </div>
  );
}
