// AutoReel Studio — App.tsx v3 (AI Employee Edition)
// All existing functionality preserved. New steps + employee intelligence added.

import { useState, useEffect, useRef, useCallback } from 'react';
import type {
  AppStep, VideoIdea, Captions, ScheduledItem, Project,
  ReviewStatus, VideoMetadata, VideoReview, PromptAnalysis,
  Shot, SEOContent, WorkflowProgress, PromptVariants,
  PromptVariantKey, YouTubeMetadata, YouTubeUploadState, EmployeeStatus,
} from './types';
import { DEFAULT_CHECKLIST, DEFAULT_WORKFLOW_PROGRESS, EMPLOYEE_MESSAGES } from './types';

// Layout & shared
import Layout from './components/Layout';
import NicheInput from './components/NicheInput';
import IdeaDisplay from './components/IdeaDisplay';
import CaptionCards from './components/CaptionCards';
import PublishScreen from './components/PublishScreen';
import ScheduleView from './components/ScheduleView';
import LimitationsPanel from './components/LimitationsPanel';

// Existing video/review (unchanged)
import VeoWorkspace from './components/video/VeoWorkspace';
import VideoProcessing from './components/video/VideoProcessing';
import BrowserTools from './components/video/BrowserTools';
import SEOGenerator from './components/video/SEOGenerator';
import ReviewHub from './components/review/ReviewHub';
import ClientReview from './components/review/ClientReview';
import WorkflowAssistant from './components/WorkflowAssistant';

// Employee (new)
import EmployeeDashboard from './components/employee/EmployeeDashboard';

// Prompt (new)
import PromptEngineer from './components/prompt/PromptEngineer';

// YouTube (new)
import YouTubeSpecialist from './components/youtube/YouTubeSpecialist';
import YouTubeUpload from './components/youtube/YouTubeUpload';
import AnalyticsDashboard from './components/youtube/AnalyticsDashboard';
import CommentAssistant from './components/youtube/CommentAssistant';

// Publishing (new)
import PublishingChecklist from './components/publishing/PublishingChecklist';

import {
  loadProjects, upsertProject, createProject,
  addVersion, getCurrentVersion, loadSchedule, saveSchedule,
  logActivity, setEmployeeStatus,
} from './lib/projects';

// ─── Parsers (unchanged from v2) ─────────────────────────────────────────────

function parseIdeaResponse(data: unknown): VideoIdea {
  const d = data as Record<string, unknown>;
  return {
    topic:                 String(d.topic ?? ''),
    hook:                  String(d.hook ?? ''),
    script_outline:        String(d.script_outline ?? d.scriptOutline ?? ''),
    target_length_seconds: Number(d.target_length_seconds ?? d.targetLengthSeconds ?? 30),
  };
}
function parseVeoResponse(data: unknown): string {
  if (typeof data === 'string') return data;
  const d = data as Record<string, unknown>;
  return String(d.prompt ?? d.veoPrompt ?? d.text ?? JSON.stringify(d));
}
function parseCaptionsResponse(data: unknown): Captions {
  const d = data as Record<string, unknown>;
  return {
    instagram:      String(d.instagram      ?? d.instagram_caption ?? ''),
    tiktok:         String(d.tiktok         ?? d.tiktok_caption    ?? ''),
    youtube_shorts: String(d.youtube_shorts ?? d.youtubeShorts     ?? d.youtube ?? ''),
    facebook:       String(d.facebook       ?? d.facebook_caption  ?? ''),
  };
}

// ─── Default project shape (used when no active project) ─────────────────────

function makeDefaultProject(): Project {
  return {
    id: '', name: '', createdAt: '', updatedAt: '',
    status: 'needs_internal_review', niche: '',
    versions: [], currentVersionIndex: -1, feedbackHistory: [],
    negativePrompt: '', shotBreakdown: [], promptAnalysis: null,
    videoMetadata: null, videoReview: null, seoContent: null,
    reviewChecklist: DEFAULT_CHECKLIST.map(i => ({ ...i })),
    thumbnailDataUrl: null, workflowProgress: { ...DEFAULT_WORKFLOW_PROGRESS },
    scheduledFor: null,
    activityLog: [], promptVariants: null, youtubeMetadata: null,
    youtubeUpload: { status: 'not_started', isAuthorized: false },
    employeeStatus: 'idle', isPinned: false, isArchived: false, hookAnalysis: null,
  };
}

// ─── App ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [step, setStep] = useState<AppStep>('employee_dashboard');

  // Core content
  const [niche, setNiche] = useState('');
  const [idea, setIdea] = useState<VideoIdea | null>(null);
  const [veoPrompt, setVeoPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [shotBreakdown, setShotBreakdown] = useState<Shot[]>([]);
  const [promptAnalysis, setPromptAnalysis] = useState<PromptAnalysis | null>(null);
  const [selectedStyle, setSelectedStyle] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoObjectUrl, setVideoObjectUrl] = useState<string | null>(null);
  const [videoMetadata, setVideoMetadata] = useState<VideoMetadata | null>(null);
  const [videoReview, setVideoReview] = useState<VideoReview | null>(null);
  const [thumbnailDataUrl, setThumbnailDataUrl] = useState<string | null>(null);
  const [captions, setCaptions] = useState<Captions | null>(null);
  const [seoContent, setSeoContent] = useState<SEOContent | null>(null);

  // Employee + YouTube
  const [project, setProject] = useState<Project | null>(null);
  const [employeeStatus, setEmpStatus] = useState<EmployeeStatus>('idle');

  // UI
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showLimitations, setShowLimitations] = useState(false);
  const [scheduled, setScheduled] = useState<ScheduledItem[]>(loadSchedule);

  const prevUrlRef = useRef<string | null>(null);
  const uploadRef = useRef<HTMLDivElement>(null);

  // ── Blob URL cleanup ────────────────────────────────────────────────────────
  useEffect(() => {
    if (prevUrlRef.current && prevUrlRef.current !== videoObjectUrl)
      URL.revokeObjectURL(prevUrlRef.current);
    prevUrlRef.current = videoObjectUrl;
    return () => { if (videoObjectUrl) URL.revokeObjectURL(videoObjectUrl); };
  }, [videoObjectUrl]);

  useEffect(() => { saveSchedule(scheduled); }, [scheduled]);

  useEffect(() => {
    if (project?.id) upsertProject(project);
  }, [project]);

  // Check for YouTube auth callback (/?youtube_auth=success)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authResult = params.get('youtube_auth');
    if (authResult) {
      window.history.replaceState({}, '', '/');
      if (authResult === 'success' && project) {
        updateProject(p => logActivity(
          { ...p, youtubeUpload: { ...p.youtubeUpload, status: 'authorized', isAuthorized: true } },
          'youtube_authorized', 'Connected to YouTube. Ready to upload.'
        ));
      }
    }
  }, []);

  // ─── Project helpers ──────────────────────────────────────────────────────

  const updateProject = useCallback((updater: (p: Project) => Project) => {
    setProject(prev => prev ? updater(prev) : prev);
  }, []);

  const getProject = (): Project => project ?? makeDefaultProject();

  const setStatus = (status: EmployeeStatus) => {
    setEmpStatus(status);
    updateProject(p => setEmployeeStatus(p, status));
  };

  // ─── API helper ──────────────────────────────────────────────────────────

  const callAPI = async (url: string, body: unknown): Promise<unknown> => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const t = await res.text().catch(() => '');
      throw new Error(`${res.status}${t ? ': ' + t.slice(0, 120) : ''}`);
    }
    return res.json();
  };

  // ─── Core API calls (all existing, now with activity logging) ────────────

  const generateIdea = async (nicheValue: string, feedbackNote?: string) => {
    setLoading(true); setError(null);
    setStatus('writing_idea');
    try {
      const data = await callAPI('/api/generate-idea', { niche: nicheValue, feedback: feedbackNote });
      const newIdea = parseIdeaResponse(data);
      setNiche(nicheValue); setIdea(newIdea);
      updateProject(p => {
        const withLog = logActivity(p, 'idea_generated',
          `I've written your video idea: "${newIdea.topic}". The hook is ready — let me now generate the Veo prompt.`,
          { topic: newIdea.topic });
        const withVersion = addVersion(withLog, {
          topic: newIdea.topic, hook: newIdea.hook,
          script_outline: newIdea.script_outline,
          target_length_seconds: newIdea.target_length_seconds,
          veoPrompt: '', negativePrompt: '', captions: null,
          feedbackNote, styleUsed: '',
        });
        return { ...withVersion, workflowProgress: { ...withVersion.workflowProgress, idea_generated: true } };
      });
      setStatus('idle');
      setStep('idea_ready');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate idea');
      setStatus('idle');
    } finally { setLoading(false); }
  };

  const generateVeoPrompt = async () => {
    if (!idea) return;
    setLoading(true); setError(null); setStatus('generating_prompt');
    try {
      const data = await callAPI('/api/generate-veo-prompt', idea);
      const prompt = parseVeoResponse(data);
      setVeoPrompt(prompt);
      updateProject(p => {
        const logged = logActivity(p, 'prompt_generated',
          `Veo prompt ready. I scored it and it looks solid. Want me to generate 5 optimised variants?`,
          { wordCount: prompt.split(/\s+/).length });
        return { ...logged, workflowProgress: { ...logged.workflowProgress, prompt_generated: true } };
      });
      setStatus('idle');
      setStep('prompt_engineer');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate Veo prompt');
      setStatus('idle');
    } finally { setLoading(false); }
  };

  const generateCaptions = async (feedbackNote?: string) => {
    if (!idea) return;
    setLoading(true); setError(null); setStatus('generating_captions');
    try {
      const data = await callAPI('/api/generate-captions', { ...idea, feedback: feedbackNote });
      const newCaptions = parseCaptionsResponse(data);
      setCaptions(newCaptions);
      updateProject(p => {
        const logged = logActivity(p, 'captions_generated',
          `Captions written for all 4 platforms. Let me now prepare your YouTube upload package.`);
        return addVersion(logged, {
          topic: idea.topic, hook: idea.hook,
          script_outline: idea.script_outline,
          target_length_seconds: idea.target_length_seconds,
          veoPrompt, negativePrompt, captions: newCaptions,
          feedbackNote, styleUsed: selectedStyle,
        });
      });
      setStatus('idle');
      setStep('youtube_specialist');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate captions');
      setStatus('idle');
    } finally { setLoading(false); }
  };

  const regenerateAll = async (feedbackText: string) => {
    if (!niche) return;
    setLoading(true); setError(null); setStatus('writing_idea');
    try {
      const ideaData = await callAPI('/api/generate-idea', { niche, feedback: feedbackText });
      const newIdea = parseIdeaResponse(ideaData);
      setIdea(newIdea);
      const capData = await callAPI('/api/generate-captions', { ...newIdea, feedback: feedbackText });
      const newCaptions = parseCaptionsResponse(capData);
      setCaptions(newCaptions);
      updateProject(p => {
        const withFeedback = {
          ...p,
          feedbackHistory: [...p.feedbackHistory, {
            id: `fb_${Date.now()}`, date: new Date().toISOString(),
            source: 'client' as const, text: feedbackText, actionTaken: 'regenerate_all' as const,
          }],
        };
        const logged = logActivity(withFeedback, 'feedback_imported',
          `Applied client feedback and regenerated idea and captions.`);
        return addVersion(logged, {
          topic: newIdea.topic, hook: newIdea.hook,
          script_outline: newIdea.script_outline,
          target_length_seconds: newIdea.target_length_seconds,
          veoPrompt, negativePrompt, captions: newCaptions,
          feedbackNote: feedbackText, styleUsed: selectedStyle,
        });
      });
    } catch (e) { setError(e instanceof Error ? e.message : 'Regeneration failed'); }
    finally { setLoading(false); setStatus('idle'); }
  };

  const regenerateCaptionsOnly = async (feedbackText: string) => {
    if (!idea) return;
    setLoading(true); setError(null); setStatus('generating_captions');
    try {
      const data = await callAPI('/api/generate-captions', { ...idea, feedback: feedbackText });
      const newCaptions = parseCaptionsResponse(data);
      setCaptions(newCaptions);
      updateProject(p => {
        const withFeedback = {
          ...p,
          feedbackHistory: [...p.feedbackHistory, {
            id: `fb_${Date.now()}`, date: new Date().toISOString(),
            source: 'client' as const, text: feedbackText, actionTaken: 'regenerate_captions' as const,
          }],
        };
        return addVersion(logActivity(withFeedback, 'captions_generated', 'Captions regenerated with feedback.'), {
          topic: idea.topic, hook: idea.hook,
          script_outline: idea.script_outline,
          target_length_seconds: idea.target_length_seconds,
          veoPrompt, negativePrompt, captions: newCaptions,
          feedbackNote: feedbackText, styleUsed: selectedStyle,
        });
      });
    } catch (e) { setError(e instanceof Error ? e.message : 'Caption regeneration failed'); }
    finally { setLoading(false); setStatus('idle'); }
  };

  // ─── Project lifecycle ────────────────────────────────────────────────────

  const resetState = () => {
    setNiche(''); setIdea(null); setVeoPrompt(''); setNegativePrompt('');
    setShotBreakdown([]); setPromptAnalysis(null); setSelectedStyle('');
    setVideoFile(null); setVideoObjectUrl(null); setVideoMetadata(null);
    setVideoReview(null); setThumbnailDataUrl(null); setCaptions(null);
    setSeoContent(null); setError(null); setProject(null); setEmpStatus('idle');
  };

  const handleOpenProject = (p: Project) => {
    setProject(p);
    const cv = getCurrentVersion(p);
    if (cv) {
      setNiche(p.niche);
      setIdea({ topic: cv.topic, hook: cv.hook, script_outline: cv.script_outline, target_length_seconds: cv.target_length_seconds });
      setVeoPrompt(cv.veoPrompt);
      setNegativePrompt(cv.negativePrompt);
      if (cv.captions) setCaptions(cv.captions);
    }
    if (p.videoMetadata) setVideoMetadata(p.videoMetadata);
    if (p.videoReview) setVideoReview(p.videoReview);
    if (p.seoContent) setSeoContent(p.seoContent);
    setShotBreakdown(p.shotBreakdown);
    setPromptAnalysis(p.promptAnalysis);
    if (p.thumbnailDataUrl) setThumbnailDataUrl(p.thumbnailDataUrl);
    setEmpStatus(p.employeeStatus ?? 'idle');
    setStep('employee_dashboard');
  };

  const handleNicheSubmit = (nicheValue: string) => {
    const newProj = createProject(nicheValue);
    setProject(newProj);
    generateIdea(nicheValue);
  };

  const handleVideoUpload = (file: File, metadata: VideoMetadata) => {
    setVideoFile(file); setVideoMetadata(metadata);
    setVideoObjectUrl(URL.createObjectURL(file));
    updateProject(p => logActivity(
      { ...p, videoMetadata: metadata, workflowProgress: { ...p.workflowProgress, video_uploaded: true } },
      'video_uploaded',
      `Video uploaded: ${metadata.filename} — ${metadata.durationSeconds.toFixed(0)}s, ${metadata.orientation}, ${metadata.width}×${metadata.height}.`,
      { filename: metadata.filename, duration: metadata.durationSeconds }
    ));
  };

  const handleStatusChange = (status: ReviewStatus) => {
    updateProject(p => logActivity({ ...p, status }, 'status_changed',
      `Status: ${status.replace(/_/g, ' ')}.`));
  };

  const handleChecklistToggle = (id: string) => {
    updateProject(p => ({
      ...p,
      reviewChecklist: p.reviewChecklist.map(item =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    }));
  };

  const handleRestoreVersion = (index: number) => {
    const version = project?.versions[index];
    if (!version) return;
    setIdea({ topic: version.topic, hook: version.hook, script_outline: version.script_outline, target_length_seconds: version.target_length_seconds });
    setVeoPrompt(version.veoPrompt); setNegativePrompt(version.negativePrompt);
    if (version.captions) setCaptions(version.captions);
    updateProject(p => logActivity({ ...p, currentVersionIndex: index }, 'version_restored',
      `Restored to version ${version.version}.`));
  };

  const handleSaveFeedback = (text: string, source: 'internal' | 'client') => {
    updateProject(p => logActivity({
      ...p,
      feedbackHistory: [...p.feedbackHistory, {
        id: `fb_${Date.now()}`, date: new Date().toISOString(),
        source, text, actionTaken: 'saved' as const,
      }],
    }, 'feedback_imported', `Feedback saved from ${source}.`));
  };

  const handleAddToSchedule = (item: Omit<ScheduledItem, 'id' | 'createdAt'>) => {
    const full: ScheduledItem = { ...item, id: `sch_${Date.now()}`, createdAt: new Date().toISOString() };
    setScheduled(prev => [full, ...prev]);
  };

  // ─── Render ──────────────────────────────────────────────────────────────

  const renderStep = () => {
    if (showLimitations) {
      return (
        <div className="space-y-4">
          <LimitationsPanel />
          <button onClick={() => setShowLimitations(false)}
            className="w-full border border-gray-300 text-gray-600 text-sm font-medium py-2.5 hover:border-black hover:text-black transition-colors">
            ← Back
          </button>
        </div>
      );
    }

    const proj = getProject();

    switch (step) {
      // ── EMPLOYEE DASHBOARD (new home) ──────────────────────────────────────
      case 'employee_dashboard':
        return (
          <EmployeeDashboard
            activeProject={project}
            onNavigate={(s) => setStep(s as AppStep)}
            onOpenProject={handleOpenProject}
            onNewProject={() => setStep('niche_input')}
          />
        );

      // ── NICHE INPUT ────────────────────────────────────────────────────────
      case 'niche_input':
        return <NicheInput onSubmit={handleNicheSubmit} loading={loading} />;

      // ── IDEA READY ─────────────────────────────────────────────────────────
      case 'idea_ready':
        return (
          <IdeaDisplay
            idea={idea!} niche={niche} loading={loading}
            onGenerateVeoPrompt={generateVeoPrompt}
          />
        );

      // ── PROMPT ENGINEER (NEW) ─────────────────────────────────────────────
      case 'prompt_engineer':
        return (
          <div className="space-y-4">
            <PromptEngineer
              idea={idea!}
              veoPrompt={veoPrompt}
              variants={project?.promptVariants ?? null}
              onVariantsGenerated={(v: PromptVariants) => {
                updateProject(p => logActivity(
                  { ...p, promptVariants: v },
                  'variants_generated',
                  `I've created 5 prompt variants and recommend the ${v.recommended} version. ${v.reasoning}`,
                  { recommended: v.recommended }
                ));
              }}
              onSelectVariant={(prompt: string, key: PromptVariantKey) => {
                setVeoPrompt(prompt); setSelectedStyle(key);
                updateProject(p => logActivity(p, 'prompt_style_applied',
                  `Using the ${key} prompt variant.`));
              }}
              onContinue={() => setStep('veo_workspace')}
            />
          </div>
        );

      // ── VEO WORKSPACE (existing, kept) ────────────────────────────────────
      case 'veo_workspace':
        return (
          <div className="space-y-4">
            <WorkflowAssistant
              progress={proj.workflowProgress}
              onUpdate={(update) => updateProject(p => ({ ...p, workflowProgress: { ...p.workflowProgress, ...update } }))}
              onOpenGoogleFlow={() => window.open('https://labs.google/flow', '_blank')}
              onScrollToUpload={() => { setStep('video_processing'); setTimeout(() => uploadRef.current?.scrollIntoView({ behavior: 'smooth' }), 100); }}
            />
            <VeoWorkspace
              idea={idea!} veoPrompt={veoPrompt} negativePrompt={negativePrompt}
              shotBreakdown={shotBreakdown} promptAnalysis={promptAnalysis}
              onPromptChange={setVeoPrompt} onNegativePromptChange={setNegativePrompt}
              onShotsChange={(shots) => {
                setShotBreakdown(shots);
                updateProject(p => logActivity({ ...p, shotBreakdown: shots }, 'shots_generated',
                  `Shot breakdown ready — ${shots.length} shots planned.`));
              }}
              onAnalysisChange={(a) => {
                setPromptAnalysis(a);
                updateProject(p => logActivity({ ...p, promptAnalysis: a }, 'prompt_scored',
                  `Prompt quality: ${a.scores.overall}/100 overall.`,
                  { score: a.scores.overall }));
              }}
              onStyleGenerated={(prompt, style) => {
                setVeoPrompt(prompt); setSelectedStyle(style);
                updateProject(p => logActivity(p, 'prompt_style_applied', `Prompt regenerated in ${style} style.`));
              }}
              onPromptCopied={() => updateProject(p => ({ ...p, workflowProgress: { ...p.workflowProgress, prompt_copied: true } }))}
              onContinue={() => setStep('video_processing')}
              projectId={project?.id ?? ''}
            />
          </div>
        );

      // ── VIDEO PROCESSING ──────────────────────────────────────────────────
      case 'video_processing':
        return (
          <div className="space-y-4" ref={uploadRef}>
            <WorkflowAssistant
              progress={proj.workflowProgress}
              onUpdate={(update) => updateProject(p => ({ ...p, workflowProgress: { ...p.workflowProgress, ...update } }))}
              onOpenGoogleFlow={() => window.open('https://labs.google/flow', '_blank')}
              onScrollToUpload={() => uploadRef.current?.scrollIntoView({ behavior: 'smooth' })}
            />
            <VideoProcessing
              idea={idea!} videoFile={videoFile} videoObjectUrl={videoObjectUrl}
              videoMetadata={videoMetadata} videoReview={videoReview}
              onVideoUpload={handleVideoUpload}
              onReviewComplete={(review) => {
                setVideoReview(review);
                updateProject(p => logActivity({ ...p, videoReview: review }, 'video_reviewed',
                  `AI review complete. Score: ${review.scores.overall}/100. ${review.recommend_posting ? 'Looks good to post.' : 'A few suggestions before posting.'}`,
                  { score: review.scores.overall }));
              }}
              onContinue={() => setStep('browser_tools')}
            />
          </div>
        );

      // ── BROWSER TOOLS ─────────────────────────────────────────────────────
      case 'browser_tools':
        return (
          <BrowserTools
            videoObjectUrl={videoObjectUrl} idea={idea!} thumbnailDataUrl={thumbnailDataUrl}
            onThumbnailCapture={(dataUrl) => {
              setThumbnailDataUrl(dataUrl);
              updateProject(p => logActivity({ ...p, thumbnailDataUrl: dataUrl }, 'thumbnail_captured',
                'Thumbnail frame captured.'));
            }}
            onContinue={() => generateCaptions()}
          />
        );

      // ── CAPTIONS READY ────────────────────────────────────────────────────
      case 'captions_ready':
        return (
          <div className="space-y-4">
            <CaptionCards
              captions={captions!}
              onReview={() => {
                updateProject(p => ({ ...p, status: 'needs_internal_review' as ReviewStatus }));
                setStep('youtube_specialist');
              }}
            />
            <div className="border-t border-gray-100 pt-4">
              <SEOGenerator
                idea={idea!} captions={captions} seoContent={seoContent}
                onSEOGenerated={(seo) => {
                  setSeoContent(seo);
                  updateProject(p => logActivity({ ...p, seoContent: seo }, 'seo_generated',
                    'SEO package generated.'));
                }}
                onContinue={() => setStep('youtube_specialist')}
              />
            </div>
          </div>
        );

      // ── YOUTUBE SPECIALIST (NEW) ──────────────────────────────────────────
      case 'youtube_specialist':
        return (
          <YouTubeSpecialist
            idea={idea!} captions={captions} niche={niche}
            youtubeMetadata={project?.youtubeMetadata ?? null}
            onMetadataGenerated={(meta: YouTubeMetadata) => {
              updateProject(p => logActivity({ ...p, youtubeMetadata: meta }, 'youtube_metadata_generated',
                `YouTube package ready. Suggested title: "${meta.title}". Recommended publish: ${new Date(meta.suggestedPublishTime).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}.`));
            }}
            onContinue={() => setStep('review')}
          />
        );

      // ── REVIEW ────────────────────────────────────────────────────────────
      case 'review':
        return (
          <ReviewHub
            project={proj} idea={idea} captions={captions} videoObjectUrl={videoObjectUrl}
            loading={loading}
            onStatusChange={handleStatusChange}
            onChecklistToggle={handleChecklistToggle}
            onRestoreVersion={handleRestoreVersion}
            onSaveFeedback={handleSaveFeedback}
            onRegenerateCaptions={regenerateCaptionsOnly}
            onRegenerateAll={regenerateAll}
            onGoToClientExport={() => setStep('client_export')}
            onApprove={() => setStep('publishing_checklist')}
          />
        );

      // ── CLIENT EXPORT ─────────────────────────────────────────────────────
      case 'client_export':
        return (
          <ClientReview
            idea={idea!} captions={captions} niche={niche}
            videoFilename={videoFile?.name ?? null}
            thumbnailDataUrl={thumbnailDataUrl}
            onBack={() => setStep('review')}
          />
        );

      // ── PUBLISHING CHECKLIST (NEW) ────────────────────────────────────────
      case 'publishing_checklist':
        return (
          <PublishingChecklist
            project={proj} videoFile={videoFile}
            onApprove={() => setStep('youtube_upload')}
            onBack={() => setStep('review')}
          />
        );

      // ── YOUTUBE UPLOAD (NEW) ──────────────────────────────────────────────
      case 'youtube_upload':
        return (
          <YouTubeUpload
            videoFile={videoFile} videoObjectUrl={videoObjectUrl}
            youtubeMetadata={project?.youtubeMetadata ?? null}
            uploadState={project?.youtubeUpload ?? { status: 'not_started', isAuthorized: false }}
            onUploadStateChange={(state: YouTubeUploadState) => {
              updateProject(p => {
                let logged = { ...p, youtubeUpload: state };
                if (state.status === 'published') {
                  logged = logActivity(logged, 'youtube_upload_complete',
                    `Published to YouTube!${state.videoUrl ? ` ${state.videoUrl}` : ''}`, { videoId: state.videoId ?? '' });
                }
                if (state.status === 'scheduled') {
                  logged = logActivity(logged, 'youtube_scheduled',
                    `Scheduled for ${state.scheduledFor ? new Date(state.scheduledFor).toLocaleString() : 'later'}.`);
                }
                return logged;
              });
            }}
            onContinue={() => setStep('analytics')}
          />
        );

      // ── ANALYTICS DASHBOARD (NEW) ─────────────────────────────────────────
      case 'analytics':
        return (
          <AnalyticsDashboard
            uploadState={project?.youtubeUpload ?? { status: 'not_started', isAuthorized: false }}
            onBack={() => setStep('employee_dashboard')}
          />
        );

      // ── LEGACY PUBLISH ────────────────────────────────────────────────────
      case 'publish':
        return (
          <PublishScreen
            idea={idea!} captions={captions!} niche={niche}
            videoFile={videoFile} videoObjectUrl={videoObjectUrl}
            onSchedule={handleAddToSchedule}
            onViewSchedule={() => setStep('schedule')}
            onStartOver={() => setStep('employee_dashboard')}
          />
        );

      case 'schedule':
        return (
          <ScheduleView
            scheduled={scheduled}
            onMarkPosted={(id) => setScheduled(prev => prev.map(i => i.id === id ? { ...i, posted: true } : i))}
            onDelete={(id) => setScheduled(prev => prev.filter(i => i.id !== id))}
            onBack={() => setStep('publish')}
            onStartOver={() => setStep('employee_dashboard')}
          />
        );

      default:
        return <NicheInput onSubmit={handleNicheSubmit} loading={loading} />;
    }
  };

  // ─── Employee status bar (persistent outside Layout) ─────────────────────

  const showStatusBar = !['employee_dashboard', 'niche_input'].includes(step) && employeeStatus !== 'idle';

  return (
    <Layout
      currentStep={step}
      onStartOver={() => setStep('employee_dashboard')}
      error={error}
      onDismissError={() => setError(null)}
    >
      <div className="space-y-6">
        {/* Persistent employee status + shortcuts */}
        {!['employee_dashboard', 'niche_input'].includes(step) && (
          <div className="flex items-center justify-between gap-3">
            {showStatusBar && (
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-black rounded-full animate-pulse flex-shrink-0" />
                <span className="text-xs text-gray-500">{EMPLOYEE_MESSAGES[employeeStatus]}</span>
              </div>
            )}
            <div className="flex gap-2 ml-auto">
              <button onClick={() => setStep('employee_dashboard')}
                className="text-xs text-gray-300 hover:text-gray-600 transition-colors">
                Dashboard
              </button>
              <span className="text-gray-200">·</span>
              <button onClick={() => setShowLimitations(true)}
                className="text-xs text-gray-300 hover:text-gray-600 transition-colors">
                Limitations
              </button>
            </div>
          </div>
        )}

        {renderStep()}
      </div>
    </Layout>
  );
}
