import { useState, useRef, useEffect } from 'react';
import type { VideoIdea, PromptAnalysis, Shot, VeoStyle } from '../../types';
import { VEO_STYLES } from '../../types';
import LimitationBanner from '../LimitationBanner';

// ─── Helper: copy to clipboard ───────────────────────────────────────────────
function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return { copied, copy };
}

// ─── ScoreBar ─────────────────────────────────────────────────────────────────
function ScoreBar({ label, score }: { label: string; score: number }) {
  const color = score >= 85 ? 'bg-black' : score >= 70 ? 'bg-gray-600' : 'bg-gray-300';
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span className="text-xs text-gray-600">{label}</span>
        <span className="text-xs font-mono font-bold text-black">{score}</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} transition-all duration-700`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface VeoWorkspaceProps {
  idea: VideoIdea;
  veoPrompt: string;
  negativePrompt: string;
  shotBreakdown: Shot[];
  promptAnalysis: PromptAnalysis | null;
  onPromptChange: (p: string) => void;
  onNegativePromptChange: (p: string) => void;
  onShotsChange: (shots: Shot[]) => void;
  onAnalysisChange: (a: PromptAnalysis) => void;
  onStyleGenerated: (prompt: string, style: string) => void;
  onPromptCopied: () => void;
  onContinue: () => void;
  projectId: string;
}

type Tab = 'editor' | 'styles' | 'analyzer' | 'negative' | 'shots';

export default function VeoWorkspace({
  idea,
  veoPrompt,
  negativePrompt,
  shotBreakdown,
  promptAnalysis,
  onPromptChange,
  onNegativePromptChange,
  onShotsChange,
  onAnalysisChange,
  onStyleGenerated,
  onPromptCopied,
  onContinue,
  projectId,
}: VeoWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<Tab>('editor');
  const [darkEditor, setDarkEditor] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [loadingStyle, setLoadingStyle] = useState<string | null>(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [loadingNegative, setLoadingNegative] = useState(false);
  const [loadingShots, setLoadingShots] = useState(false);
  const [loadingImprove, setLoadingImprove] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState<string>('');
  const [negItems, setNegItems] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { copied: promptCopied, copy: copyPrompt } = useCopy();
  const { copied: negCopied, copy: copyNeg } = useCopy();
  const { copied: shotsCopied, copy: copyShots } = useCopy();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const wordCount = veoPrompt.trim().split(/\s+/).filter(Boolean).length;
  const charCount = veoPrompt.length;
  const complexity =
    charCount < 200 ? 'Simple' :
    charCount < 500 ? 'Moderate' :
    charCount < 1000 ? 'Complex' : 'Very Complex';

  // ── API calls ───────────────────────────────────────────────────────────────

  const generateWithStyle = async (style: VeoStyle) => {
    setLoadingStyle(style);
    setSelectedStyle(style);
    setError(null);
    try {
      const res = await fetch('/api/generate-veo-style', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea, style }),
      });
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json();
      onStyleGenerated(data.prompt, style);
      setActiveTab('editor');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Style generation failed');
    } finally {
      setLoadingStyle(null);
    }
  };

  const runAnalysis = async () => {
    setLoadingAnalysis(true);
    setError(null);
    try {
      const res = await fetch('/api/analyze-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: veoPrompt, idea }),
      });
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json();
      onAnalysisChange(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Analysis failed');
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const generateNegative = async () => {
    setLoadingNegative(true);
    setError(null);
    try {
      const res = await fetch('/api/generate-negative-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea, style: selectedStyle }),
      });
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json();
      onNegativePromptChange(data.negative_prompt);
      setNegItems(data.items ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Negative prompt generation failed');
    } finally {
      setLoadingNegative(false);
    }
  };

  const generateShots = async () => {
    setLoadingShots(true);
    setError(null);
    try {
      const res = await fetch('/api/generate-shot-breakdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea, veoPrompt }),
      });
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json();
      onShotsChange(data.shots ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Shot breakdown failed');
    } finally {
      setLoadingShots(false);
    }
  };

  const improvePrompt = async () => {
    if (!promptAnalysis) return;
    setLoadingImprove(true);
    setError(null);
    try {
      const res = await fetch('/api/improve-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalPrompt: veoPrompt,
          idea,
          weaknesses: promptAnalysis.weaknesses,
          suggestions: promptAnalysis.suggestions,
        }),
      });
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json();
      onPromptChange(data.prompt);
      setActiveTab('editor');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Prompt improvement failed');
    } finally {
      setLoadingImprove(false);
    }
  };

  const handleCopyPrompt = async () => {
    await copyPrompt(veoPrompt);
    onPromptCopied();
  };

  const handleDownload = () => {
    const blob = new Blob([veoPrompt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `veo-prompt-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const TABS: { id: Tab; label: string }[] = [
    { id: 'editor',   label: 'Prompt Editor' },
    { id: 'styles',   label: 'Styles' },
    { id: 'analyzer', label: 'Quality' },
    { id: 'negative', label: 'Negative' },
    { id: 'shots',    label: 'Shot Breakdown' },
  ];

  const editorContent = (
    <div className={`space-y-3 ${fullscreen ? 'h-full flex flex-col' : ''}`}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={handleCopyPrompt}
          className={`text-xs px-3 py-1.5 border font-medium transition-colors flex items-center gap-1 ${
            promptCopied ? 'border-black bg-black text-white' : 'border-gray-300 hover:border-black text-gray-600'
          }`}
        >
          {promptCopied ? '✓ Copied' : 'Copy prompt'}
        </button>
        <button
          onClick={() => { textareaRef.current?.select(); }}
          className="text-xs px-3 py-1.5 border border-gray-300 hover:border-black font-medium transition-colors text-gray-600"
        >
          Select all
        </button>
        <button
          onClick={handleDownload}
          className="text-xs px-3 py-1.5 border border-gray-300 hover:border-black font-medium transition-colors text-gray-600"
        >
          Download .txt
        </button>
        <button
          onClick={() => onPromptChange('')}
          className="text-xs px-3 py-1.5 border border-gray-300 hover:border-black font-medium transition-colors text-gray-600"
        >
          Reset
        </button>
        <button
          onClick={() => setDarkEditor(!darkEditor)}
          className="text-xs px-3 py-1.5 border border-gray-300 hover:border-black font-medium transition-colors text-gray-600"
        >
          {darkEditor ? 'Light' : 'Dark'} theme
        </button>
        <button
          onClick={() => setFullscreen(!fullscreen)}
          className="text-xs px-3 py-1.5 border border-gray-300 hover:border-black font-medium transition-colors text-gray-600 ml-auto"
        >
          {fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
        </button>
      </div>

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        value={veoPrompt}
        onChange={(e) => onPromptChange(e.target.value)}
        className={`w-full font-mono text-sm leading-relaxed p-4 border outline-none resize-none transition-colors ${
          fullscreen ? 'flex-1' : 'h-72'
        } ${
          darkEditor
            ? 'bg-gray-900 text-green-400 border-gray-700 focus:border-gray-500'
            : 'bg-white text-gray-800 border-gray-200 focus:border-black'
        }`}
        placeholder="Your Veo prompt will appear here. You can edit it freely..."
      />

      {/* Stats */}
      <div className="flex flex-wrap gap-4 text-xs text-gray-500">
        <span><strong className="text-black font-mono">{wordCount}</strong> words</span>
        <span><strong className="text-black font-mono">{charCount}</strong> characters</span>
        <span>
          Complexity:{' '}
          <strong className="text-black">{complexity}</strong>
        </span>
        {selectedStyle && (
          <span>Style: <strong className="text-black">{selectedStyle}</strong></span>
        )}
      </div>
    </div>
  );

  // Fullscreen overlay
  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-white p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-black">Veo Prompt — Fullscreen Editor</h3>
          <button onClick={() => setFullscreen(false)} className="text-gray-500 hover:text-black text-sm border border-gray-200 px-3 py-1">
            ✕ Exit fullscreen
          </button>
        </div>
        {editorContent}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Video Automation — Prompt Workspace</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Veo Prompt Studio</h2>
      </div>

      {/* External tool links with honest warning */}
      <LimitationBanner title="Manual video generation required" variant="warning">
        Google does not provide a free public API that allows this app to generate Veo videos automatically.
        Use the prompt below, then generate your video manually in Google Flow or Google Vids.
        <div className="flex gap-2 mt-2">
          <a href="https://labs.google/flow" target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs border border-black px-3 py-1.5 font-medium hover:bg-black hover:text-white transition-colors">
            Open Google Flow ↗
          </a>
          <a href="https://vids.new" target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs border border-gray-400 px-3 py-1.5 font-medium hover:border-black transition-colors">
            Open Google Vids ↗
          </a>
        </div>
      </LimitationBanner>

      {/* Error */}
      {error && (
        <div className="border border-black bg-black text-white text-xs px-4 py-2 flex justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* Tab navigation */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-0 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`text-xs px-4 py-2.5 font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-black text-black'
                  : 'border-transparent text-gray-400 hover:text-black'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      {activeTab === 'editor' && editorContent}

      {activeTab === 'styles' && (
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Select a style to regenerate the Veo prompt with that aesthetic. The idea (topic, hook, script) stays unchanged.
          </p>
          <div className="flex flex-wrap gap-2">
            {VEO_STYLES.map((style) => (
              <button
                key={style}
                onClick={() => generateWithStyle(style)}
                disabled={loadingStyle !== null}
                className={`text-xs border px-3 py-1.5 font-medium transition-colors disabled:opacity-40 ${
                  selectedStyle === style
                    ? 'bg-black text-white border-black'
                    : 'border-gray-300 text-gray-600 hover:border-black hover:text-black'
                }`}
              >
                {loadingStyle === style ? (
                  <span className="flex items-center gap-1">
                    <span className="inline-block w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
                    {style}
                  </span>
                ) : style}
              </button>
            ))}
          </div>
          {selectedStyle && (
            <p className="text-xs text-gray-500">
              Last style applied: <strong className="text-black">{selectedStyle}</strong>.
              Switch to the Prompt Editor tab to see and edit the result.
            </p>
          )}
        </div>
      )}

      {activeTab === 'analyzer' && (
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <p className="text-sm text-gray-600 flex-1">
              Ask Gemini to score your current prompt on 7 dimensions. If the overall score is below 85,
              you'll be offered an automatic improvement.
            </p>
            <button
              onClick={runAnalysis}
              disabled={loadingAnalysis || !veoPrompt}
              className="flex-shrink-0 bg-black text-white text-xs font-medium px-4 py-2 hover:bg-gray-900 disabled:opacity-40 transition-colors"
            >
              {loadingAnalysis ? 'Analyzing…' : 'Analyze prompt'}
            </button>
          </div>

          {promptAnalysis && (
            <div className="space-y-5">
              {/* Score bars */}
              <div className="border border-gray-200 p-4 space-y-3">
                <div className="flex items-baseline justify-between">
                  <p className="text-xs uppercase tracking-widest font-semibold text-black">Quality Scores</p>
                  <span className="text-2xl font-mono font-bold text-black">{promptAnalysis.scores.overall}</span>
                </div>
                <ScoreBar label="Visual Detail"      score={promptAnalysis.scores.visual_detail} />
                <ScoreBar label="Camera Direction"   score={promptAnalysis.scores.camera_direction} />
                <ScoreBar label="Lighting"           score={promptAnalysis.scores.lighting} />
                <ScoreBar label="Motion"             score={promptAnalysis.scores.motion} />
                <ScoreBar label="Scene Consistency"  score={promptAnalysis.scores.scene_consistency} />
                <ScoreBar label="Prompt Clarity"     score={promptAnalysis.scores.prompt_clarity} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="border border-gray-100 p-3 space-y-1.5">
                  <p className="font-semibold text-black uppercase tracking-widest text-xs">Strengths</p>
                  {promptAnalysis.strengths.map((s, i) => <p key={i} className="text-gray-600">+ {s}</p>)}
                </div>
                <div className="border border-gray-100 p-3 space-y-1.5">
                  <p className="font-semibold text-black uppercase tracking-widest text-xs">Weaknesses</p>
                  {promptAnalysis.weaknesses.map((w, i) => <p key={i} className="text-gray-600">– {w}</p>)}
                </div>
                <div className="border border-gray-100 p-3 space-y-1.5">
                  <p className="font-semibold text-black uppercase tracking-widest text-xs">Suggestions</p>
                  {promptAnalysis.suggestions.map((s, i) => <p key={i} className="text-gray-600">→ {s}</p>)}
                </div>
              </div>

              {promptAnalysis.scores.overall < 85 && (
                <button
                  onClick={improvePrompt}
                  disabled={loadingImprove}
                  className="w-full border border-black text-black text-sm font-medium py-2.5 hover:bg-black hover:text-white disabled:opacity-40 transition-colors flex items-center justify-center gap-2"
                >
                  {loadingImprove ? (
                    <><span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> Improving prompt…</>
                  ) : (
                    `↑ Improve prompt (current score: ${promptAnalysis.scores.overall}/100)`
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'negative' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <p className="text-sm text-gray-600 flex-1">
              Generate a professional negative prompt listing everything Veo should avoid.
            </p>
            <button
              onClick={generateNegative}
              disabled={loadingNegative}
              className="flex-shrink-0 bg-black text-white text-xs font-medium px-4 py-2 hover:bg-gray-900 disabled:opacity-40 transition-colors"
            >
              {loadingNegative ? 'Generating…' : 'Generate negative prompt'}
            </button>
          </div>

          {negativePrompt && (
            <div className="space-y-3">
              <div className="border border-gray-200">
                <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-100">
                  <span className="text-xs uppercase tracking-widest font-medium text-gray-400">Negative Prompt</span>
                  <button
                    onClick={() => copyNeg(negativePrompt)}
                    className={`text-xs px-3 py-1 border font-medium transition-colors ${
                      negCopied ? 'border-black bg-black text-white' : 'border-gray-300 hover:border-black text-gray-600'
                    }`}
                  >
                    {negCopied ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="font-mono text-xs p-4 text-gray-700 whitespace-pre-wrap leading-relaxed bg-white">
                  {negativePrompt}
                </pre>
              </div>

              {negItems.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {negItems.map((item, i) => (
                    <span key={i} className="text-xs border border-gray-200 px-2.5 py-1 text-gray-600 bg-gray-50">
                      – {item}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'shots' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <p className="text-sm text-gray-600 flex-1">
              Break the video into 5 individual shots with scene, camera, lighting, and timing details.
            </p>
            <div className="flex gap-2">
              {shotBreakdown.length > 0 && (
                <button
                  onClick={() => copyShots(shotBreakdown.map(s =>
                    `SHOT ${s.number}\nScene: ${s.scene}\nCamera: ${s.camera_movement}\nLighting: ${s.lighting}\nSubject: ${s.subject}\nAction: ${s.action}\nTransition: ${s.transition}\nDuration: ${s.duration_estimate}`
                  ).join('\n\n'))}
                  className={`text-xs px-3 py-1.5 border font-medium transition-colors ${
                    shotsCopied ? 'border-black bg-black text-white' : 'border-gray-300 hover:border-black text-gray-600'
                  }`}
                >
                  {shotsCopied ? '✓ All copied' : 'Copy all'}
                </button>
              )}
              <button
                onClick={generateShots}
                disabled={loadingShots || !veoPrompt}
                className="flex-shrink-0 bg-black text-white text-xs font-medium px-4 py-2 hover:bg-gray-900 disabled:opacity-40 transition-colors"
              >
                {loadingShots ? 'Generating…' : shotBreakdown.length > 0 ? 'Regenerate' : 'Generate shots'}
              </button>
            </div>
          </div>

          {shotBreakdown.length > 0 && (
            <div className="space-y-3">
              {shotBreakdown.map((shot) => (
                <ShotCard key={shot.number} shot={shot} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Continue CTA */}
      <div className="border-t border-gray-100 pt-4">
        <button
          onClick={onContinue}
          disabled={!veoPrompt}
          className="w-full bg-black text-white text-sm font-medium py-3 hover:bg-gray-900 disabled:opacity-40 transition-colors flex items-center justify-center gap-2"
        >
          Continue to video upload →
        </button>
        <p className="text-xs text-gray-400 text-center mt-2">
          After generating your video in Google Flow / Vids, upload it on the next screen
        </p>
      </div>
    </div>
  );
}

function ShotCard({ shot }: { shot: Shot }) {
  const { copied, copy } = useCopy();
  const shotText = `SHOT ${shot.number}\nScene: ${shot.scene}\nCamera: ${shot.camera_movement}\nLighting: ${shot.lighting}\nSubject: ${shot.subject}\nAction: ${shot.action}\nTransition: ${shot.transition}\nDuration: ${shot.duration_estimate}`;

  return (
    <div className="border border-gray-200">
      <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-100">
        <span className="text-xs font-mono font-bold text-black">SHOT {shot.number}</span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">{shot.duration_estimate}</span>
          <button
            onClick={() => copy(shotText)}
            className={`text-xs px-2 py-1 border font-medium transition-colors ${
              copied ? 'border-black bg-black text-white' : 'border-gray-200 text-gray-500 hover:border-black'
            }`}
          >
            {copied ? '✓' : 'Copy'}
          </button>
        </div>
      </div>
      <div className="px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
        {[
          ['Scene', shot.scene],
          ['Camera', shot.camera_movement],
          ['Lighting', shot.lighting],
          ['Subject', shot.subject],
          ['Action', shot.action],
          ['Transition', shot.transition],
        ].map(([label, value]) => (
          <div key={label}>
            <p className="text-gray-400 uppercase tracking-widest font-medium text-xs mb-0.5">{label}</p>
            <p className="text-gray-800 leading-snug">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
