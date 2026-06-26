import { useState, useEffect } from 'react';
import type { Project, PublishCheckItem } from '../../types';
import { getCurrentVersion } from '../../lib/projects';

interface PublishingChecklistProps {
  project: Project;
  videoFile: File | null;
  onApprove: () => void;
  onBack: () => void;
}

type CheckStatus = 'pass' | 'fail' | 'warning' | 'pending';

function buildChecklist(project: Project, videoFile: File | null): PublishCheckItem[] {
  const cv = getCurrentVersion(project);
  const meta = project.youtubeMetadata;
  const review = project.videoReview;
  const checklist: PublishCheckItem[] = [];

  // Video exists
  checklist.push({
    id: 'video', label: 'Video file uploaded',
    status: videoFile ? 'pass' : 'fail',
    detail: videoFile ? `${videoFile.name} (${(videoFile.size / 1024 / 1024).toFixed(1)} MB)` : 'Upload your video in the Video Processing step.',
  });

  // YouTube metadata
  checklist.push({
    id: 'metadata', label: 'YouTube metadata generated',
    status: meta ? 'pass' : 'fail',
    detail: meta ? 'Title, description, tags ready.' : 'Generate YouTube package in the YouTube Specialist step.',
  });

  // Title length
  const titleLen = meta?.title?.length ?? 0;
  checklist.push({
    id: 'title_len', label: 'Title under 70 characters',
    status: !meta ? 'pending' : titleLen <= 70 ? 'pass' : 'warning',
    detail: meta ? `${titleLen}/70 characters${titleLen > 70 ? ' — consider shortening' : ''}` : 'Pending metadata.',
  });

  // Description quality
  const descLen = meta?.description?.length ?? 0;
  checklist.push({
    id: 'description', label: 'Description is present (100+ chars)',
    status: !meta ? 'pending' : descLen >= 100 ? 'pass' : 'warning',
    detail: meta ? `${descLen} characters` : 'Pending metadata.',
  });

  // Tags
  const tagCount = meta?.tags?.length ?? 0;
  checklist.push({
    id: 'tags', label: 'Tags added (5 or more)',
    status: !meta ? 'pending' : tagCount >= 5 ? 'pass' : 'warning',
    detail: meta ? `${tagCount} tags` : 'Pending metadata.',
  });

  // Captions
  checklist.push({
    id: 'captions', label: 'Platform captions generated',
    status: cv?.captions ? 'pass' : 'warning',
    detail: cv?.captions ? 'Instagram, TikTok, YouTube Shorts, Facebook' : 'Optional but recommended.',
  });

  // AI score
  const aiScore = review?.scores.overall ?? 0;
  checklist.push({
    id: 'ai_score', label: 'AI video score ≥ 70/100',
    status: !review ? 'pending' : aiScore >= 70 ? 'pass' : aiScore >= 50 ? 'warning' : 'fail',
    detail: review ? `AI score: ${aiScore}/100${aiScore < 70 ? ' — consider improvements' : ''}` : 'Run AI review in Video Processing.',
  });

  // Hook quality
  const hookAnalysis = project.hookAnalysis;
  checklist.push({
    id: 'hook', label: 'Hook analysed',
    status: hookAnalysis ? 'pass' : 'warning',
    detail: hookAnalysis ?? 'Run hook analysis in Prompt Engineer (optional but recommended).',
  });

  // Review approved
  checklist.push({
    id: 'approved', label: 'Content approved',
    status: ['approved', 'ready_to_publish', 'posted'].includes(project.status) ? 'pass' : 'fail',
    detail: ['approved', 'ready_to_publish', 'posted'].includes(project.status)
      ? 'Approved in review workflow.'
      : 'Complete the review workflow and approve the content.',
  });

  return checklist;
}

const STATUS_ICON: Record<CheckStatus, string> = {
  pass:    '✓',
  fail:    '✕',
  warning: '⚠',
  pending: '○',
};

const STATUS_COLOR: Record<CheckStatus, string> = {
  pass:    'text-black',
  fail:    'text-gray-400',
  warning: 'text-gray-600',
  pending: 'text-gray-300',
};

export default function PublishingChecklist({ project, videoFile, onApprove, onBack }: PublishingChecklistProps) {
  const [items, setItems] = useState<PublishCheckItem[]>([]);

  useEffect(() => {
    setItems(buildChecklist(project, videoFile));
  }, [project, videoFile]);

  const failCount = items.filter(i => i.status === 'fail').length;
  const warnCount = items.filter(i => i.status === 'warning').length;
  const passCount = items.filter(i => i.status === 'pass').length;
  const canPublish = failCount === 0;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Pre-flight Check</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Publishing Checklist</h2>
        <p className="text-sm text-gray-500 mt-1">
          I verify everything is ready before upload. All required items must pass.
        </p>
      </div>

      {/* Score summary */}
      <div className="grid grid-cols-3 border border-gray-200 divide-x divide-gray-100">
        <div className="px-4 py-3 text-center">
          <p className="text-2xl font-mono font-bold text-black">{passCount}</p>
          <p className="text-xs text-gray-400 mt-0.5">Passed</p>
        </div>
        <div className="px-4 py-3 text-center">
          <p className={`text-2xl font-mono font-bold ${warnCount > 0 ? 'text-gray-600' : 'text-gray-200'}`}>{warnCount}</p>
          <p className="text-xs text-gray-400 mt-0.5">Warnings</p>
        </div>
        <div className="px-4 py-3 text-center">
          <p className={`text-2xl font-mono font-bold ${failCount > 0 ? 'text-black' : 'text-gray-200'}`}>{failCount}</p>
          <p className="text-xs text-gray-400 mt-0.5">Failed</p>
        </div>
      </div>

      {/* Checklist */}
      <div className="divide-y divide-gray-50 border border-gray-200">
        {items.map((item) => (
          <div key={item.id} className="flex items-start gap-3 px-4 py-3">
            <span className={`flex-shrink-0 font-mono text-sm font-bold w-4 pt-0.5 ${STATUS_COLOR[item.status]}`}>
              {STATUS_ICON[item.status]}
            </span>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium ${item.status === 'fail' || item.status === 'pending' ? 'text-gray-400' : 'text-black'}`}>
                {item.label}
              </p>
              {item.detail && (
                <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{item.detail}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Fail reason */}
      {failCount > 0 && (
        <div className="border-l-2 border-gray-400 bg-gray-50 px-4 py-3">
          <p className="text-xs text-gray-600 leading-relaxed">
            <strong className="text-black">{failCount} item{failCount !== 1 ? 's' : ''} need attention</strong> before uploading.
            Fix the items marked ✕ above, then return to this checklist.
          </p>
        </div>
      )}

      {warnCount > 0 && failCount === 0 && (
        <div className="border-l-2 border-gray-300 bg-gray-50 px-4 py-3">
          <p className="text-xs text-gray-600">
            {warnCount} warning{warnCount !== 1 ? 's' : ''} — not blocking, but worth reviewing.
          </p>
        </div>
      )}

      {canPublish && (
        <div className="border border-black px-4 py-3 bg-black">
          <p className="text-xs text-white font-medium">✓ All required checks passed — ready to upload</p>
        </div>
      )}

      <div className="flex gap-2">
        <button onClick={onBack}
          className="flex-1 border border-gray-300 text-gray-600 text-sm font-medium py-2.5 hover:border-black hover:text-black transition-colors">
          ← Back
        </button>
        <button
          onClick={onApprove}
          disabled={!canPublish}
          className="flex-1 bg-black text-white text-sm font-medium py-2.5 hover:bg-gray-900 disabled:opacity-40 transition-colors"
        >
          Proceed to upload →
        </button>
      </div>
    </div>
  );
}
