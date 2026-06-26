import { useState } from 'react';
import type { WorkflowProgress } from '../types';

interface WorkflowAssistantProps {
  progress: WorkflowProgress;
  onUpdate: (update: Partial<WorkflowProgress>) => void;
  onOpenGoogleFlow: () => void;
  onScrollToUpload: () => void;
}

interface Step {
  key: keyof WorkflowProgress;
  label: string;
  type: 'auto' | 'button' | 'confirm';
  action?: () => void;
  actionLabel?: string;
}

export default function WorkflowAssistant({
  progress,
  onUpdate,
  onOpenGoogleFlow,
  onScrollToUpload,
}: WorkflowAssistantProps) {
  const [collapsed, setCollapsed] = useState(false);

  const steps: Step[] = [
    { key: 'idea_generated',            label: 'Idea generated',          type: 'auto' },
    { key: 'prompt_generated',          label: 'Prompt generated',        type: 'auto' },
    { key: 'prompt_copied',             label: 'Prompt copied',           type: 'button', actionLabel: 'Mark copied', action: () => onUpdate({ prompt_copied: true }) },
    { key: 'google_flow_opened',        label: 'Google Flow opened',      type: 'button', actionLabel: 'Open Google Flow', action: () => { onOpenGoogleFlow(); onUpdate({ google_flow_opened: true }); } },
    { key: 'video_confirmed_generated', label: 'Video generated in Flow', type: 'confirm', actionLabel: 'I generated my video', action: () => onUpdate({ video_confirmed_generated: true }) },
    { key: 'video_confirmed_downloaded',label: 'Video downloaded',        type: 'confirm', actionLabel: 'I downloaded my video', action: () => onUpdate({ video_confirmed_downloaded: true }) },
    { key: 'video_uploaded',            label: 'Video uploaded here',     type: 'button', actionLabel: 'Go to upload', action: onScrollToUpload },
    { key: 'captions_generated',        label: 'Captions generated',      type: 'auto' },
  ];

  const completedCount = steps.filter((s) => progress[s.key]).length;
  const percent = Math.round((completedCount / steps.length) * 100);

  return (
    <div className="border border-gray-200 bg-white">
      {/* Header */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-100 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-xs uppercase tracking-widest font-semibold text-black">Workflow</span>
          <span className="text-xs text-gray-500">{completedCount}/{steps.length} steps · {percent}%</span>
        </div>
        <svg
          className={`w-4 h-4 text-gray-400 transition-transform ${collapsed ? '' : 'rotate-180'}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Progress bar */}
      <div className="h-0.5 bg-gray-100">
        <div
          className="h-full bg-black transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>

      {/* Steps */}
      {!collapsed && (
        <div className="divide-y divide-gray-50">
          {steps.map((step, i) => {
            const done = progress[step.key];
            const prevDone = i === 0 || progress[steps[i - 1].key];
            const isActive = !done && prevDone;

            return (
              <div
                key={step.key}
                className={`flex items-center justify-between px-4 py-2.5 ${
                  done ? 'opacity-50' : isActive ? 'bg-white' : 'opacity-30'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`flex-shrink-0 w-5 h-5 rounded-full border flex items-center justify-center text-xs font-mono ${
                    done ? 'bg-black border-black text-white' : isActive ? 'border-black' : 'border-gray-300'
                  }`}>
                    {done ? (
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <span className="text-gray-400">{i + 1}</span>
                    )}
                  </span>
                  <span className="text-xs text-black">{step.label}</span>
                </div>

                {!done && isActive && step.type !== 'auto' && step.action && (
                  <button
                    onClick={step.action}
                    className="text-xs border border-black px-2.5 py-1 font-medium hover:bg-black hover:text-white transition-colors flex-shrink-0 ml-2"
                  >
                    {step.actionLabel}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Honest limitation notice */}
      {!collapsed && (
        <div className="border-t border-gray-100 px-4 py-2.5 bg-gray-50">
          <p className="text-xs text-gray-500">
            <strong className="text-black">Steps 4–6 are manual.</strong> Google does not provide a free public API
            to automate video generation or download from Google Flow / Google Vids.
          </p>
        </div>
      )}
    </div>
  );
}
