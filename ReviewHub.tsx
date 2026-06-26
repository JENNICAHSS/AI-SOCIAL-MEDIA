import { useState } from 'react';
import type {
  Project, ReviewStatus, ReviewChecklistItem, ContentVersion, FeedbackEntry, VideoIdea, Captions,
} from '../../types';
import { REVIEW_STATUS_LABELS } from '../../types';
import ApprovalChecklist from './ApprovalChecklist';
import VersionHistory from './VersionHistory';
import FeedbackImport from './FeedbackImport';

const STATUS_ORDER: ReviewStatus[] = [
  'draft_created', 'needs_internal_review', 'changes_requested',
  'approved', 'ready_to_publish', 'posted',
];

interface ReviewHubProps {
  project: Project;
  idea: VideoIdea | null;
  captions: Captions | null;
  videoObjectUrl: string | null;
  loading: boolean;
  onStatusChange: (status: ReviewStatus) => void;
  onChecklistToggle: (id: string) => void;
  onRestoreVersion: (index: number) => void;
  onSaveFeedback: (text: string, source: 'internal' | 'client') => void;
  onRegenerateCaptions: (text: string) => void;
  onRegenerateAll: (text: string) => void;
  onGoToClientExport: () => void;
  onApprove: () => void;
}

type Tab = 'workflow' | 'checklist' | 'versions' | 'feedback';

function StatusDot({ status, active, complete }: { status: ReviewStatus; active: boolean; complete: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
        complete ? 'bg-black' : active ? 'bg-black ring-2 ring-gray-300' : 'bg-gray-200'
      }`} />
      <span className={`text-xs ${active ? 'font-semibold text-black' : complete ? 'text-gray-500' : 'text-gray-300'}`}>
        {REVIEW_STATUS_LABELS[status]}
      </span>
    </div>
  );
}

export default function ReviewHub({
  project, idea, captions, videoObjectUrl, loading,
  onStatusChange, onChecklistToggle, onRestoreVersion,
  onSaveFeedback, onRegenerateCaptions, onRegenerateAll,
  onGoToClientExport, onApprove,
}: ReviewHubProps) {
  const [activeTab, setActiveTab] = useState<Tab>('workflow');
  const allChecked = project.reviewChecklist.every((i) => i.checked);
  const currentStatusIdx = STATUS_ORDER.indexOf(project.status);

  const TABS: { id: Tab; label: string }[] = [
    { id: 'workflow',  label: 'Workflow' },
    { id: 'checklist', label: `Checklist (${project.reviewChecklist.filter(i => i.checked).length}/${project.reviewChecklist.length})` },
    { id: 'versions',  label: `Versions (${project.versions.length})` },
    { id: 'feedback',  label: `Feedback (${project.feedbackHistory.length})` },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Step 04 — Review Workflow</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Review &amp; Approval</h2>
      </div>

      {/* Current status banner */}
      <div className="flex items-center justify-between border border-gray-200 px-4 py-3 bg-gray-50">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-widest">Current Status</p>
          <p className="text-base font-bold text-black mt-0.5">{REVIEW_STATUS_LABELS[project.status]}</p>
        </div>
        <div className="flex flex-col gap-1 items-end">
          {STATUS_ORDER.map((s, i) => (
            <StatusDot key={s} status={s} active={s === project.status} complete={i < currentStatusIdx} />
          ))}
        </div>
      </div>

      {/* Tab navigation */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-0 overflow-x-auto">
          {TABS.map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`text-xs px-4 py-2.5 font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id ? 'border-black text-black' : 'border-transparent text-gray-400 hover:text-black'
              }`}>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Workflow tab */}
      {activeTab === 'workflow' && (
        <div className="space-y-5">
          {/* Content summary */}
          {idea && (
            <div className="border border-gray-200 divide-y divide-gray-100">
              <div className="px-4 py-3">
                <p className="text-xs text-gray-400 uppercase tracking-widest">Topic</p>
                <p className="text-sm font-medium text-black mt-0.5">{idea.topic}</p>
              </div>
              <div className="px-4 py-3">
                <p className="text-xs text-gray-400 uppercase tracking-widest">Hook</p>
                <p className="text-sm text-gray-700 italic mt-0.5">"{idea.hook}"</p>
              </div>
              {videoObjectUrl && (
                <div className="px-4 py-3">
                  <p className="text-xs text-gray-400 uppercase tracking-widest mb-2">Video</p>
                  <video src={videoObjectUrl} controls className="w-full max-h-40 bg-black object-contain" />
                </div>
              )}
              {captions && (
                <div className="px-4 py-3 space-y-2">
                  <p className="text-xs text-gray-400 uppercase tracking-widest">Captions</p>
                  {(['instagram', 'tiktok', 'youtube_shorts', 'facebook'] as const).map((k) => (
                    <div key={k}>
                      <p className="text-xs font-semibold text-black capitalize">{k.replace('_', ' ')}</p>
                      <p className="text-xs text-gray-600 bg-gray-50 p-2 mt-0.5 leading-relaxed">{captions[k]}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Action buttons */}
          <div className="space-y-2">
            {project.status === 'draft_created' && (
              <button onClick={() => onStatusChange('needs_internal_review')}
                className="w-full border border-black text-black text-sm font-medium py-2.5 hover:bg-black hover:text-white transition-colors">
                Submit for internal review →
              </button>
            )}
            {project.status === 'needs_internal_review' && (
              <div className="flex gap-2">
                <button onClick={() => onStatusChange('changes_requested')}
                  className="flex-1 border border-gray-300 text-gray-700 text-sm font-medium py-2.5 hover:border-black transition-colors">
                  Request changes
                </button>
                <button onClick={() => onStatusChange('approved')}
                  disabled={!allChecked}
                  className="flex-1 bg-black text-white text-sm font-medium py-2.5 hover:bg-gray-900 disabled:opacity-40 transition-colors"
                  title={!allChecked ? 'Complete the checklist first' : undefined}>
                  Approve →
                </button>
              </div>
            )}
            {project.status === 'changes_requested' && (
              <button onClick={() => setActiveTab('feedback')}
                className="w-full border border-black text-black text-sm font-medium py-2.5 hover:bg-black hover:text-white transition-colors">
                Import feedback & regenerate →
              </button>
            )}
            {project.status === 'approved' && (
              <button onClick={() => onStatusChange('ready_to_publish')}
                className="w-full bg-black text-white text-sm font-medium py-2.5 hover:bg-gray-900 transition-colors">
                Mark ready to publish →
              </button>
            )}
            {project.status === 'ready_to_publish' && (
              <div className="space-y-2">
                <button onClick={onApprove}
                  className="w-full bg-black text-white text-sm font-medium py-2.5 hover:bg-gray-900 transition-colors">
                  Proceed to Publish screen →
                </button>
                <button onClick={() => onStatusChange('posted')}
                  className="w-full border border-gray-300 text-gray-600 text-sm font-medium py-2.5 hover:border-black hover:text-black transition-colors">
                  Mark as posted ✓
                </button>
              </div>
            )}
            {project.status === 'posted' && (
              <div className="border border-gray-200 px-4 py-3 bg-gray-50 text-center">
                <p className="text-sm font-semibold text-black">✓ Posted</p>
                <p className="text-xs text-gray-500 mt-0.5">This project is complete.</p>
              </div>
            )}

            {/* Send to client */}
            {['draft_created', 'needs_internal_review', 'changes_requested', 'approved', 'ready_to_publish'].includes(project.status) && (
              <button onClick={onGoToClientExport}
                className="w-full border border-gray-200 text-gray-500 text-xs font-medium py-2 hover:border-black hover:text-black transition-colors">
                Send to client for review (manual export)
              </button>
            )}

            {!allChecked && project.status === 'needs_internal_review' && (
              <p className="text-xs text-center text-gray-400">
                Complete the checklist before approving ({project.reviewChecklist.filter(i => i.checked).length}/{project.reviewChecklist.length} done)
              </p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'checklist' && (
        <ApprovalChecklist items={project.reviewChecklist} onToggle={onChecklistToggle} />
      )}

      {activeTab === 'versions' && (
        <VersionHistory
          versions={project.versions}
          currentIndex={project.currentVersionIndex}
          onRestore={onRestoreVersion}
        />
      )}

      {activeTab === 'feedback' && (
        <FeedbackImport
          feedbackHistory={project.feedbackHistory}
          loading={loading}
          onSaveOnly={(text) => onSaveFeedback(text, 'client')}
          onRegenerateCaptions={onRegenerateCaptions}
          onRegenerateAll={onRegenerateAll}
        />
      )}
    </div>
  );
}
