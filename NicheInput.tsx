import { useState } from 'react';

interface NicheInputProps {
  onSubmit: (niche: string) => void;
  loading: boolean;
}

export default function NicheInput({ onSubmit, loading }: NicheInputProps) {
  const [value, setValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim()) onSubmit(value.trim());
  };

  return (
    <div className="py-8">
      {/* Headline section */}
      <div className="mb-10">
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium mb-3">
          Short-form video planning
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-black leading-tight">
          What's your video about?
        </h1>
        <p className="mt-3 text-gray-500 text-sm leading-relaxed max-w-md">
          Enter your content niche or a rough topic. Gemini generates a video
          idea, a Veo prompt you can paste into Google Vids, and platform-ready
          captions — all from a single input.
        </p>
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="niche" className="block text-xs uppercase tracking-widest font-medium text-black mb-2">
            Your niche / topic
          </label>
          <textarea
            id="niche"
            rows={3}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="e.g. 60-second home barista tips, skincare for professionals"
            className="w-full border border-gray-300 focus:border-black outline-none px-4 py-3 text-sm resize-none transition-colors placeholder:text-gray-300"
            disabled={loading}
          />
        </div>

        <button
          type="submit"
          disabled={loading || !value.trim()}
          className="w-full sm:w-auto bg-black text-white text-sm font-medium px-8 py-3 hover:bg-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Generating idea…
            </>
          ) : (
            <>
              Generate video idea
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </>
          )}
        </button>
      </form>

      {/* Examples */}
      <div className="mt-8 border-t border-gray-100 pt-6">
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium mb-3">
          Example niches
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            'Personal finance for Gen Z',
            'Quick plant-based recipes',
            'Side hustle ideas 2025',
            'Dog training tips',
            'Tech desk setup tours',
          ].map((ex) => (
            <button
              key={ex}
              onClick={() => setValue(ex)}
              disabled={loading}
              className="text-xs border border-gray-200 px-3 py-1.5 text-gray-500 hover:border-black hover:text-black transition-colors disabled:opacity-40"
            >
              {ex}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
