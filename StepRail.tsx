import type { AppStep } from '../types';

const STAGES: { ids: AppStep[]; label: string; num: string }[] = [
  { ids: ['niche_input', 'idea_ready'],                                    label: 'Idea',     num: '01' },
  { ids: ['prompt_engineer', 'veo_workspace', 'video_processing', 'browser_tools'], label: 'Video',    num: '02' },
  { ids: ['captions_ready', 'seo_generation', 'youtube_specialist'],       label: 'Captions', num: '03' },
  { ids: ['review', 'client_export', 'publishing_checklist'],              label: 'Review',   num: '04' },
  { ids: ['youtube_upload', 'publish', 'schedule', 'analytics'],           label: 'Publish',  num: '05' },
];

const HIDDEN: AppStep[] = ['employee_dashboard'];

export default function StepRail({ currentStep }: { currentStep: AppStep }) {
  if (HIDDEN.includes(currentStep)) return null;
  const idx = STAGES.findIndex(s => s.ids.includes(currentStep));

  return (
    <nav className="w-full border-b border-gray-200 bg-white" aria-label="Progress">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        <ol className="flex items-stretch gap-0 overflow-x-auto">
          {STAGES.map((stage, i) => {
            const done = i < idx; const active = i === idx; const last = i === STAGES.length - 1;
            return (
              <li key={stage.num} className="flex items-center gap-2 flex-shrink-0">
                <div className={`flex items-center gap-2 py-3 px-2 sm:px-3 border-b-2 transition-all ${active ? 'border-black' : done ? 'border-gray-400' : 'border-transparent'}`}>
                  <span className={`text-xs font-mono font-bold tracking-tight ${active ? 'text-black' : done ? 'text-gray-500' : 'text-gray-300'}`}>{stage.num}</span>
                  <span className={`text-xs uppercase tracking-widest font-medium whitespace-nowrap ${active ? 'text-black' : done ? 'text-gray-500' : 'text-gray-300'}`}>{stage.label}</span>
                  {done && <svg className="w-3 h-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>}
                </div>
                {!last && <span className="text-gray-200 text-xs select-none flex-shrink-0">›</span>}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
