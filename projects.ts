// src/lib/projects.ts
// localStorage helpers for the project library — v2 with activity log + archive/pin/search.

import type {
  Project, ReviewStatus, ContentVersion, WorkflowProgress,
  ActivityEvent, ActivityEventType, YouTubeMetadata, YouTubeUploadState,
  PromptVariants, EmployeeStatus,
} from '../types';
import { DEFAULT_CHECKLIST, DEFAULT_WORKFLOW_PROGRESS, EMPLOYEE_MESSAGES } from '../types';

const STORAGE_KEY  = 'autoreel_projects';
const SCHEDULE_KEY = 'autoreel_schedule';

// ─── Read / write ────────────────────────────────────────────────────────────

export function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Project[]) : [];
  } catch { return []; }
}

export function saveProjects(projects: Project[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(projects)); } catch {}
}

export function loadProject(id: string): Project | null {
  return loadProjects().find((p) => p.id === id) ?? null;
}

export function upsertProject(project: Project): void {
  const all = loadProjects();
  const idx = all.findIndex((p) => p.id === project.id);
  const updated = { ...project, updatedAt: new Date().toISOString() };
  if (idx >= 0) { all[idx] = updated; } else { all.unshift(updated); }
  saveProjects(all);
}

export function deleteProject(id: string): void {
  saveProjects(loadProjects().filter((p) => p.id !== id));
}

export function archiveProject(id: string): void {
  const all = loadProjects();
  const idx = all.findIndex((p) => p.id === id);
  if (idx >= 0) {
    all[idx] = { ...all[idx], isArchived: true, updatedAt: new Date().toISOString() };
    saveProjects(all);
  }
}

export function pinProject(id: string, pinned: boolean): void {
  const all = loadProjects();
  const idx = all.findIndex((p) => p.id === id);
  if (idx >= 0) {
    all[idx] = { ...all[idx], isPinned: pinned, updatedAt: new Date().toISOString() };
    saveProjects(all);
  }
}

export function duplicateProject(id: string): Project | null {
  const src = loadProject(id);
  if (!src) return null;
  const copy: Project = {
    ...src,
    id: `proj_${Date.now()}_copy`,
    name: `${src.name} (copy)`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: 'draft_created',
    youtubeUpload: { status: 'not_started', isAuthorized: false },
    activityLog: [{
      id: `act_${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'project_created',
      message: `Duplicated from "${src.name}".`,
    }],
  };
  upsertProject(copy);
  return copy;
}

export function exportProject(project: Project): void {
  const json = JSON.stringify(project, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${project.name.replace(/\s+/g, '-')}-export.json`;
  a.click();
}

export function searchProjects(query: string): Project[] {
  const q = query.toLowerCase();
  return loadProjects().filter((p) => {
    if (!q) return !p.isArchived;
    const cv = p.versions[p.currentVersionIndex];
    return (
      p.name.toLowerCase().includes(q) ||
      p.niche.toLowerCase().includes(q) ||
      (cv?.topic?.toLowerCase().includes(q) ?? false)
    );
  });
}

// ─── Create ─────────────────────────────────────────────────────────────────

export function createProject(niche: string, name?: string): Project {
  const now = new Date().toISOString();
  const proj: Project = {
    id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: name ?? `${niche.slice(0, 40)} — ${new Date().toLocaleDateString()}`,
    createdAt: now,
    updatedAt: now,
    status: 'draft_created',
    niche,
    versions: [],
    currentVersionIndex: -1,
    feedbackHistory: [],
    negativePrompt: '',
    shotBreakdown: [],
    promptAnalysis: null,
    videoMetadata: null,
    videoReview: null,
    seoContent: null,
    reviewChecklist: DEFAULT_CHECKLIST.map((i) => ({ ...i })),
    thumbnailDataUrl: null,
    workflowProgress: { ...DEFAULT_WORKFLOW_PROGRESS },
    scheduledFor: null,
    // Employee extensions
    activityLog: [{
      id: `act_${Date.now()}`,
      timestamp: now,
      type: 'project_created',
      message: `Project created for niche: "${niche}".`,
    }],
    promptVariants: null,
    youtubeMetadata: null,
    youtubeUpload: { status: 'not_started', isAuthorized: false },
    employeeStatus: 'idle',
    isPinned: false,
    isArchived: false,
    hookAnalysis: null,
  };
  return proj;
}

// ─── Activity log ─────────────────────────────────────────────────────────────

export function logActivity(
  project: Project,
  type: ActivityEventType,
  message: string,
  metadata?: Record<string, string | number | boolean>
): Project {
  const event: ActivityEvent = {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    timestamp: new Date().toISOString(),
    type,
    message,
    metadata,
  };
  return { ...project, activityLog: [...(project.activityLog ?? []), event] };
}

// ─── Version management ──────────────────────────────────────────────────────

export function addVersion(project: Project, partial: Omit<ContentVersion, 'version' | 'createdAt'>): Project {
  const version = project.versions.length + 1;
  const newVersion: ContentVersion = { ...partial, version, createdAt: new Date().toISOString() };
  return {
    ...project,
    versions: [...project.versions, newVersion],
    currentVersionIndex: project.versions.length,
  };
}

export function getCurrentVersion(project: Project): ContentVersion | null {
  if (project.currentVersionIndex < 0 || project.versions.length === 0) return null;
  return project.versions[project.currentVersionIndex] ?? null;
}

// ─── Status helpers ──────────────────────────────────────────────────────────

export function setStatus(project: Project, status: ReviewStatus): Project {
  return logActivity(
    { ...project, status },
    'status_changed',
    `Status changed to: ${status.replace(/_/g, ' ')}.`
  );
}

export function setEmployeeStatus(project: Project, status: EmployeeStatus): Project {
  return { ...project, employeeStatus: status };
}

// ─── Workflow progress ───────────────────────────────────────────────────────

export function updateWorkflow(project: Project, update: Partial<WorkflowProgress>): Project {
  return { ...project, workflowProgress: { ...project.workflowProgress, ...update } };
}

// ─── Schedule ────────────────────────────────────────────────────────────────

export function loadSchedule() {
  try { const r = localStorage.getItem(SCHEDULE_KEY); return r ? JSON.parse(r) : []; } catch { return []; }
}

export function saveSchedule(items: unknown[]): void {
  try { localStorage.setItem(SCHEDULE_KEY, JSON.stringify(items)); } catch {}
}

// ─── Compute next action (pure logic — no API) ────────────────────────────────

export interface NextAction {
  label: string;      // CTA button label
  step: string;       // AppStep to navigate to
  message: string;    // Employee's natural language status
  isWaiting: boolean; // True if waiting for user input
}

export function getNextAction(project: Project): NextAction {
  const cv = getCurrentVersion(project);
  const wp = project.workflowProgress;

  if (!cv) return { label: 'Generate video idea', step: 'niche_input', message: 'Ready to start. What should the video be about?', isWaiting: true };
  if (!cv.veoPrompt) return { label: 'Generate Veo prompt →', step: 'idea_ready', message: `I've written your video idea. Let me now generate the Veo prompt.`, isWaiting: false };
  if (!project.promptVariants) return { label: 'Create prompt variants →', step: 'prompt_engineer', message: `Prompt is ready. I can create 5 optimised variants — let me do that.`, isWaiting: false };
  if (!wp.video_uploaded) return { label: 'Upload your video →', step: 'video_processing', message: `Prompt complete. Paste it into Google Flow, generate your video, then upload it here.`, isWaiting: true };
  if (!cv.captions) return { label: 'Generate captions →', step: 'captions_ready', message: `Video uploaded. I'll now write platform captions.`, isWaiting: false };
  if (!project.youtubeMetadata) return { label: 'Prepare YouTube package →', step: 'youtube_specialist', message: `Captions done. Let me prepare your complete YouTube upload package.`, isWaiting: false };
  if (project.status === 'draft_created' || project.status === 'needs_internal_review') return { label: 'Review & approve →', step: 'review', message: `YouTube package ready. I need your approval before publishing.`, isWaiting: true };
  if (project.youtubeUpload.status === 'not_started' || project.youtubeUpload.status === 'ready') return { label: 'Upload to YouTube →', step: 'youtube_upload', message: `Approved. Ready to upload to YouTube.`, isWaiting: true };
  if (project.youtubeUpload.status === 'published') return { label: 'View analytics →', step: 'analytics', message: `Published. I'm monitoring performance.`, isWaiting: false };
  return { label: 'Continue →', step: 'review', message: 'Continuing review workflow.', isWaiting: false };
}
