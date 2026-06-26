import { useState, useEffect } from 'react';
import type { Project, EmployeeStatus } from '../../types';
import { EMPLOYEE_MESSAGES } from '../../types';
import { getNextAction, loadProjects, deleteProject, archiveProject, pinProject, duplicateProject, exportProject } from '../../lib/projects';
import ActivityTimeline from './ActivityTimeline';

interface EmployeeDashboardProps {
  activeProject: Project | null;
  onNavigate: (step: string) => void;
  onOpenProject: (project: Project) => void;
  onNewProject: () => void;
}

// ── Workflow step definitions (what counts as done for progress) ──────────────
const WORKFLOW_STEPS = [
  { key: 'idea',       label: 'Idea written',          check: (p: Project) => (p.versions.length > 0) },
  { key: 'prompt',     label: 'Veo prompt generated',  check: (p: Project) => Boolean(p.versions[p.currentVersionIndex]?.veoPrompt) },
  { key: 'variants',   label: 'Prompt variants ready', check: (p: Project) => Boolean(p.promptVariants) },
  { key: 'video',      label: 'Video uploaded',        check: (p: Project) => p.workflowProgress.video_uploaded },
  { key: 'captions',   label: 'Captions written',      check: (p: Project) => Boolean(p.versions[p.currentVersionIndex]?.captions) },
  { key: 'youtube',    label: 'YouTube package ready', check: (p: Project) => Boolean(p.youtubeMetadata) },
  { key: 'approved',   label: 'Content approved',      check: (p: Project) => ['approved','ready_to_publish','posted'].includes(p.status) },
  { key: 'published',  label: 'Published',             check: (p: Project) => p.youtubeUpload?.status === 'published' },
];

function ProgressRing({ percent }: { percent: number }) {
  const r = 28;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - percent / 100);
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" className="flex-shrink-0">
      <circle cx="36" cy="36" r={r} fill="none" stroke="#f3f3f3" strokeWidth="3" />
      <circle
        cx="36" cy="36" r={r} fill="none" stroke="black" strokeWidth="3"
        strokeDasharray={circ} strokeDashoffset={offset}
        transform="rotate(-90 36 36)" strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
      <text x="36" y="40" textAnchor="middle" className="font-mono" fontSize="13" fontWeight="700" fill="#000">
        {percent}%
      </text>
    </svg>
  );
}

function StatusDot({ status }: { status: EmployeeStatus }) {
  const isActive = !['idle', 'scheduled', 'published'].includes(status);
  return (
    <div className="flex items-center gap-2">
      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isActive ? 'bg-black animate-pulse' : 'bg-gray-400'}`} />
      <span className="text-sm text-black font-medium">{EMPLOYEE_MESSAGES[status]}</span>
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function EmployeeDashboard({ activeProject, onNavigate, onOpenProject, onNewProject }: EmployeeDashboardProps) {
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const all = loadProjects();
    setRecentProjects(all.filter(p => !p.isArchived));
  }, []);

  const next = activeProject ? getNextAction(activeProject) : null;
  const completedSteps = activeProject
    ? WORKFLOW_STEPS.filter(s => s.check(activeProject)).length
    : 0;
  const percent = Math.round((completedSteps / WORKFLOW_STEPS.length) * 100);

  const filtered = search
    ? recentProjects.filter(p =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.niche.toLowerCase().includes(search.toLowerCase())
      )
    : recentProjects;

  const pinned = filtered.filter(p => p.isPinned);
  const recent = filtered.filter(p => !p.isPinned).slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">AutoReel Studio</p>
          <h1 className="text-2xl font-bold tracking-tight mt-0.5">AI Employee</h1>
          <p className="text-xs text-gray-400 mt-1">YouTube Shorts specialist</p>
        </div>
        <button
          onClick={onNewProject}
          className="bg-black text-white text-xs font-medium px-4 py-2 hover:bg-gray-900 transition-colors flex items-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New project
        </button>
      </div>

      {/* Active project panel */}
      {activeProject ? (
        <div className="border border-gray-200">
          {/* Employee status bar */}
          <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
            <StatusDot status={activeProject.employeeStatus ?? 'idle'} />
          </div>

          {/* Main content */}
          <div className="px-5 py-4 flex gap-5 items-start">
            <ProgressRing percent={percent} />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-black text-sm truncate">{activeProject.name}</p>
              <p className="text-xs text-gray-500 mt-0.5">{activeProject.niche}</p>

              {/* Completed steps */}
              <div className="mt-3 space-y-1">
                {WORKFLOW_STEPS.map((s) => {
                  const done = s.check(activeProject);
                  const isCurrent = !done && WORKFLOW_STEPS.slice(0, WORKFLOW_STEPS.indexOf(s)).every(prev => prev.check(activeProject));
                  return (
                    <div key={s.key} className={`flex items-center gap-2 text-xs ${done ? 'text-gray-400' : isCurrent ? 'text-black font-medium' : 'text-gray-200'}`}>
                      <span className="font-mono w-3 text-center flex-shrink-0">
                        {done ? '✓' : isCurrent ? '↻' : '○'}
                      </span>
                      <span>{s.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Next action CTA */}
          {next && (
            <div className="px-5 py-3 border-t border-gray-100">
              <p className="text-xs text-gray-500 mb-2 leading-relaxed">"{next.message}"</p>
              <button
                onClick={() => onNavigate(next.step)}
                className="w-full bg-black text-white text-sm font-medium py-2.5 hover:bg-gray-900 transition-colors"
              >
                {next.label}
              </button>
            </div>
          )}

          {/* Activity */}
          {(activeProject.activityLog?.length ?? 0) > 0 && (
            <div className="px-5 pt-3 pb-4 border-t border-gray-100">
              <p className="text-xs uppercase tracking-widest font-medium text-gray-400 mb-3">Recent Activity</p>
              <ActivityTimeline events={activeProject.activityLog} maxVisible={5} />
            </div>
          )}
        </div>
      ) : (
        /* No active project — welcome state */
        <div className="border border-dashed border-gray-200 py-10 text-center">
          <div className="w-12 h-12 mx-auto border border-gray-200 flex items-center justify-center mb-4">
            <span className="text-gray-300 font-mono text-sm font-bold">AR</span>
          </div>
          <p className="text-sm text-gray-500">No active project.</p>
          <button onClick={onNewProject} className="mt-3 text-xs underline text-gray-400 hover:text-black transition-colors">
            Start your first project →
          </button>
        </div>
      )}

      {/* Project library */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs uppercase tracking-widest font-medium text-gray-400">Projects</p>
          <input
            type="search"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="text-xs border border-gray-200 px-2.5 py-1.5 outline-none focus:border-black w-28 transition-colors"
          />
        </div>

        {/* Pinned */}
        {pinned.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs text-gray-400">Pinned</p>
            {pinned.map(p => (
              <ProjectRow
                key={p.id}
                project={p}
                isActive={p.id === activeProject?.id}
                onOpen={() => onOpenProject(p)}
                onDelete={() => setConfirmDelete(p.id)}
                confirmDelete={confirmDelete === p.id}
                onConfirmDelete={() => {
                  deleteProject(p.id);
                  setRecentProjects(prev => prev.filter(x => x.id !== p.id));
                  setConfirmDelete(null);
                }}
                onCancelDelete={() => setConfirmDelete(null)}
                onDuplicate={() => {
                  const copy = duplicateProject(p.id);
                  if (copy) setRecentProjects(prev => [copy, ...prev]);
                }}
                onExport={() => exportProject(p)}
              />
            ))}
          </div>
        )}

        {/* Recent */}
        <div className="divide-y divide-gray-50 border border-gray-100">
          {recent.length === 0 && (
            <p className="text-xs text-gray-400 text-center py-6">
              {search ? 'No projects match your search.' : 'No projects yet.'}
            </p>
          )}
          {recent.map(p => (
            <ProjectRow
              key={p.id}
              project={p}
              isActive={p.id === activeProject?.id}
              onOpen={() => onOpenProject(p)}
              onDelete={() => setConfirmDelete(p.id)}
              confirmDelete={confirmDelete === p.id}
              onConfirmDelete={() => {
                deleteProject(p.id);
                setRecentProjects(prev => prev.filter(x => x.id !== p.id));
                setConfirmDelete(null);
              }}
              onCancelDelete={() => setConfirmDelete(null)}
              onDuplicate={() => {
                const copy = duplicateProject(p.id);
                if (copy) setRecentProjects(prev => [copy, ...prev]);
              }}
              onExport={() => exportProject(p)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ── ProjectRow sub-component ──────────────────────────────────────────────────
interface ProjectRowProps {
  project: Project;
  isActive: boolean;
  onOpen: () => void;
  onDelete: () => void;
  confirmDelete: boolean;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
  onDuplicate: () => void;
  onExport: () => void;
}

const STATUS_DOT: Record<string, string> = {
  draft_created: 'bg-gray-300',
  needs_internal_review: 'bg-gray-600',
  changes_requested: 'bg-gray-500',
  approved: 'bg-black',
  ready_to_publish: 'bg-black',
  posted: 'bg-gray-400',
};

function ProjectRow({ project, isActive, onOpen, onDelete, confirmDelete, onConfirmDelete, onCancelDelete, onDuplicate, onExport }: ProjectRowProps) {
  const cv = project.versions[project.currentVersionIndex];
  return (
    <div className={`flex items-center gap-3 px-4 py-3 ${isActive ? 'bg-gray-50' : 'hover:bg-gray-50'} transition-colors`}>
      <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${STATUS_DOT[project.status] ?? 'bg-gray-300'}`} />
      <div className="flex-1 min-w-0 cursor-pointer" onClick={onOpen}>
        <p className="text-sm font-medium text-black truncate">{project.name}</p>
        <p className="text-xs text-gray-400 truncate">{cv?.topic ?? project.niche} · {formatDate(project.updatedAt)}</p>
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        {!confirmDelete ? (
          <>
            <button onClick={onOpen} className="text-xs bg-black text-white px-2.5 py-1 font-medium hover:bg-gray-800 transition-colors">
              {isActive ? 'Active' : 'Open'}
            </button>
            <button onClick={onDuplicate} className="text-xs text-gray-400 hover:text-black px-1.5 py-1 transition-colors" title="Duplicate">⊞</button>
            <button onClick={onExport} className="text-xs text-gray-400 hover:text-black px-1.5 py-1 transition-colors" title="Export JSON">↓</button>
            <button onClick={onDelete} className="text-xs text-gray-300 hover:text-black px-1.5 py-1 transition-colors" title="Delete">✕</button>
          </>
        ) : (
          <>
            <button onClick={onConfirmDelete} className="text-xs border border-black bg-black text-white px-2 py-1 font-medium">Delete</button>
            <button onClick={onCancelDelete} className="text-xs border border-gray-300 text-gray-500 px-2 py-1">Cancel</button>
          </>
        )}
      </div>
    </div>
  );
}
