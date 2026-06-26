import { useState, useEffect } from 'react';
import type { Project, ReviewStatus } from '../types';
import { REVIEW_STATUS_LABELS } from '../types';
import { loadProjects, deleteProject as deleteFromStorage } from '../lib/projects';

interface ProjectLibraryProps {
  onOpenProject: (project: Project) => void;
  onNewProject: () => void;
}

const STATUS_STYLES: Record<ReviewStatus, string> = {
  draft_created:         'text-gray-500',
  needs_internal_review: 'text-black font-medium',
  changes_requested:     'text-gray-700 font-medium',
  approved:              'text-black font-semibold',
  ready_to_publish:      'text-black font-bold',
  posted:                'text-gray-400',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function ProjectLibrary({ onOpenProject, onNewProject }: ProjectLibraryProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    setProjects(loadProjects());
  }, []);

  const handleDelete = (id: string) => {
    deleteFromStorage(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setConfirmDelete(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">AutoReel Studio</p>
          <h1 className="text-2xl font-bold tracking-tight mt-1">Project Library</h1>
        </div>
        <button
          onClick={onNewProject}
          className="bg-black text-white text-sm font-medium px-5 py-2.5 hover:bg-gray-900 transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New project
        </button>
      </div>

      {/* Limitation notice */}
      <div className="border-l-2 border-gray-400 bg-gray-50 px-4 py-3 text-xs text-gray-600">
        <strong className="text-black">Free Review Mode:</strong> Projects are stored only in your browser using localStorage.
        If you clear browser data or switch devices, projects will not be available.
        No cloud sync, login, or database is used.
      </div>

      {/* Empty state */}
      {projects.length === 0 && (
        <div className="border border-dashed border-gray-200 py-16 text-center">
          <svg className="mx-auto w-10 h-10 text-gray-200 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          <p className="text-gray-500 text-sm">No projects yet.</p>
          <button onClick={onNewProject} className="mt-3 text-xs underline text-gray-400 hover:text-black">
            Create your first project →
          </button>
        </div>
      )}

      {/* Project list */}
      {projects.length > 0 && (
        <div className="divide-y divide-gray-100 border border-gray-200">
          {projects.map((project) => {
            const cv = project.versions[project.currentVersionIndex];
            return (
              <div key={project.id} className="px-5 py-4 flex items-start gap-4 hover:bg-gray-50 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <p className="text-sm font-semibold text-black truncate">{project.name}</p>
                    <span className={`text-xs ${STATUS_STYLES[project.status]}`}>
                      {REVIEW_STATUS_LABELS[project.status]}
                    </span>
                  </div>
                  {cv && (
                    <p className="text-xs text-gray-500 mt-0.5 truncate">
                      v{cv.version} · {cv.topic}
                    </p>
                  )}
                  <div className="flex gap-3 mt-1 text-xs text-gray-400">
                    <span>Created {formatDate(project.createdAt)}</span>
                    <span>·</span>
                    <span>Updated {formatDate(project.updatedAt)}</span>
                    {project.versions.length > 0 && (
                      <>
                        <span>·</span>
                        <span>{project.versions.length} version{project.versions.length !== 1 ? 's' : ''}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => onOpenProject(project)}
                    className="text-xs bg-black text-white px-3 py-1.5 font-medium hover:bg-gray-800 transition-colors"
                  >
                    Open
                  </button>
                  {confirmDelete === project.id ? (
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleDelete(project.id)}
                        className="text-xs border border-black bg-black text-white px-2 py-1"
                      >
                        Delete
                      </button>
                      <button
                        onClick={() => setConfirmDelete(null)}
                        className="text-xs border border-gray-300 px-2 py-1 text-gray-500"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDelete(project.id)}
                      className="text-xs text-gray-400 hover:text-black px-2 py-1"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
