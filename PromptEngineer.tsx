import { useState } from 'react';
import type { VideoIdea, PromptVariants, PromptVariantKey } from '../../types';
import LimitationBanner from '../LimitationBanner';

interface PromptEngineerProps {
  idea: VideoIdea;
  veoPrompt: string;
  variants: PromptVariants | null;
  onVariantsGenerated: (v: PromptVariants) => void;
  onSelectVariant: (prompt: string, key: PromptVariantKey) => void;
  onContinue: () => void;
}

const VARIANT_LABELS: Record<PromptVariantKey, string> = {
  original:    'Original',
  optimized:   'Optimized',
  alternative: 'Alternative',
  creative:    'Creative',
  safe:        'Safe',
};

const VARIANT_DESCRIPTIONS: Record<PromptVariantKey, string> = {
  original:    'Your original prompt, unchanged.',
  optimized:   'Improved camera directions, lighting detail, and clarity.',
  alternative: 'A different visual approach to the same concept.',
  creative:    'Bold, experimental visual storytelling.',
  safe:        'Conservative, highly predictable output.',
};

function useCopy(text: string) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return { copied, copy };
}

function VariantCard({
  variantKey, prompt, isRecommended, isSelected, onSelect,
}: {
  variantKey: PromptVariantKey;
  prompt: string;
  isRecommended: boolean;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const { copied, copy } = useCopy(prompt);
  const words = prompt.trim().split(/\s+/).length;

  return (
    <div className={`border transition-colors ${isSelected ? 'border-black' : 'border-gray-200 hover:border-gray-300'}`}>
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100 bg-gray-50">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-black uppercase tracking-widest">
            {VARIANT_LABELS[variantKey]}
          </span>
          {isRecommended && (
            <span className="text-xs bg-black text-white px-1.5 py-0.5 font-medium">Recommended</span>
          )}
          {isSelected && !isRecommended && (
            <span className="text-xs border border-black text-black px-1.5 py-0.5 font-medium">Selected</span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-400 font-mono">{words}w</span>
          <button
            onClick={copy}
            className={`text-xs px-2.5 py-1 border font-medium transition-colors ${copied ? 'border-black bg-black text-white' : 'border-gray-300 text-gray-500 hover:border-black hover:text-black'}`}
          >
            {copied ? '✓' : 'Copy'}
          </button>
        </div>
      </div>
      <div className="px-4 py-3">
        <p className="text-xs text-gray-500 mb-2">{VARIANT_DESCRIPTIONS[variantKey]}</p>
        <p className="text-xs font-mono text-gray-700 leading-relaxed line-clamp-5">{prompt}</p>
      </div>
      <div className="px-4 py-2.5 border-t border-gray-50">
        <button
          onClick={onSelect}
          className={`w-full text-xs font-medium py-2 transition-colors ${isSelected ? 'bg-black text-white' : 'border border-gray-300 text-gray-600 hover:border-black hover:text-black'}`}
        >
          {isSelected ? '✓ This variant selected' : `Use ${VARIANT_LABELS[variantKey]} version`}
        </button>
      </div>
    </div>
  );
}

export default function PromptEngineer({
  idea, veoPrompt, variants, onVariantsGenerated, onSelectVariant, onContinue,
}: PromptEngineerProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<PromptVariantKey | null>(null);
  const [hookAnalysis, setHookAnalysis] = useState<{ score: number; verdict: string; improved_hook: string; reasoning: string } | null>(null);
  const [loadingHook, setLoadingHook] = useState(false);

  const generateVariants = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/generate-prompt-variants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea, veoPrompt }),
      });
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json() as PromptVariants;
      onVariantsGenerated(data);
      setSelectedKey(data.recommended);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate variants');
    } finally {
      setLoading(false);
    }
  };

  const analyzeHook = async () => {
    setLoadingHook(true);
    try {
      const res = await fetch('/api/analyze-hook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hook: idea.hook, topic: idea.topic, niche: idea.script_outline.slice(0, 100) }),
      });
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json();
      setHookAnalysis(data);
    } catch { /* silent */ }
    finally { setLoadingHook(false); }
  };

  const handleSelect = (key: PromptVariantKey) => {
    if (!variants) return;
    setSelectedKey(key);
    onSelectVariant(variants[key], key);
  };

  const VARIANT_KEYS: PromptVariantKey[] = ['original', 'optimized', 'alternative', 'creative', 'safe'];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Prompt Engineering</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Prompt Variants</h2>
        <p className="text-sm text-gray-500 mt-1">
          I'll create 5 versions of your prompt and recommend the strongest one. Each takes a different approach to the same content goal.
        </p>
      </div>

      {/* Hook analysis */}
      <div className="border border-gray-200">
        <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-100">
          <div>
            <p className="text-xs uppercase tracking-widest font-semibold text-black">Hook Analysis</p>
            <p className="text-xs text-gray-500 mt-0.5 italic">"{idea.hook}"</p>
          </div>
          <button
            onClick={analyzeHook}
            disabled={loadingHook}
            className="text-xs bg-black text-white px-3 py-1.5 font-medium hover:bg-gray-900 disabled:opacity-40 transition-colors flex-shrink-0"
          >
            {loadingHook ? 'Analysing…' : 'Analyse hook'}
          </button>
        </div>
        {hookAnalysis && (
          <div className="px-4 py-3 space-y-2">
            <div className="flex items-center gap-3">
              <span className="text-2xl font-mono font-bold text-black">{hookAnalysis.score}</span>
              <span className={`text-xs font-semibold border px-2 py-0.5 ${hookAnalysis.score >= 80 ? 'border-black text-black' : hookAnalysis.score >= 60 ? 'border-gray-500 text-gray-700' : 'border-gray-300 text-gray-400'}`}>
                {hookAnalysis.verdict}
              </span>
              <p className="text-xs text-gray-500 flex-1">{hookAnalysis.reasoning}</p>
            </div>
            {hookAnalysis.score < 80 && (
              <div className="bg-gray-50 border-l-2 border-gray-400 px-3 py-2">
                <p className="text-xs text-gray-500 uppercase tracking-widest font-medium mb-0.5">Improved hook</p>
                <p className="text-sm text-black italic">"{hookAnalysis.improved_hook}"</p>
              </div>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="border border-black bg-black text-white text-xs px-4 py-2 flex justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* Generate button */}
      {!variants ? (
        <button
          onClick={generateVariants}
          disabled={loading || !veoPrompt}
          className="w-full bg-black text-white text-sm font-medium py-3 hover:bg-gray-900 disabled:opacity-40 transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <><span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Creating 5 prompt variants…</>
          ) : (
            'Generate 5 prompt variants →'
          )}
        </button>
      ) : (
        <button
          onClick={generateVariants}
          disabled={loading}
          className="w-full border border-gray-300 text-gray-500 text-xs font-medium py-2 hover:border-black hover:text-black disabled:opacity-40 transition-colors"
        >
          {loading ? 'Regenerating…' : 'Regenerate all variants'}
        </button>
      )}

      {/* AI Comparison */}
      {variants && (
        <div className="space-y-5">
          <div className="border border-gray-200">
            <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
              <p className="text-xs uppercase tracking-widest font-semibold text-black">My Assessment</p>
            </div>
            <div className="px-4 py-3 space-y-2 text-xs">
              <div className="border-l-2 border-black pl-3">
                <p className="font-semibold text-black">Recommendation: {VARIANT_LABELS[variants.recommended]}</p>
                <p className="text-gray-600 mt-0.5 leading-relaxed">{variants.reasoning}</p>
              </div>
              <p className="text-gray-500 leading-relaxed">{variants.comparison}</p>
            </div>
          </div>

          {/* 5 variant cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {VARIANT_KEYS.map((key) => (
              <VariantCard
                key={key}
                variantKey={key}
                prompt={variants[key]}
                isRecommended={key === variants.recommended}
                isSelected={key === selectedKey}
                onSelect={() => handleSelect(key)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Continue */}
      <div className="border-t border-gray-100 pt-4">
        <button
          onClick={onContinue}
          disabled={!veoPrompt}
          className="w-full bg-black text-white text-sm font-medium py-3 hover:bg-gray-900 disabled:opacity-40 transition-colors"
        >
          {selectedKey
            ? `Continue with ${VARIANT_LABELS[selectedKey]} prompt →`
            : 'Continue to video upload →'}
        </button>
        {!variants && (
          <p className="text-xs text-gray-400 text-center mt-1.5">
            You can skip variants and continue with your existing prompt
          </p>
        )}
      </div>
    </div>
  );
}
