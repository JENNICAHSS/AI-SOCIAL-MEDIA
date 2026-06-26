// ---------------------------------------------------------------------------
// AutoReel Studio — unified types (v2 — extended with review & video modules)
// ---------------------------------------------------------------------------

// ─── Core content ───────────────────────────────────────────────────────────

export interface VideoIdea {
  topic: string;
  hook: string;
  script_outline: string;
  target_length_seconds: number;
}

export interface Captions {
  instagram: string;
  tiktok: string;
  youtube_shorts: string;
  facebook: string;
}

// ─── Review workflow ────────────────────────────────────────────────────────

export type ReviewStatus =
  | 'draft_created'
  | 'needs_internal_review'
  | 'changes_requested'
  | 'approved'
  | 'ready_to_publish'
  | 'posted';

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  draft_created:         'Draft Created',
  needs_internal_review: 'Needs Internal Review',
  changes_requested:     'Changes Requested',
  approved:              'Approved',
  ready_to_publish:      'Ready to Publish',
  posted:                'Posted',
};

export interface ReviewChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export const DEFAULT_CHECKLIST: ReviewChecklistItem[] = [
  { id: 'topic',      label: 'Topic reviewed',                      checked: false },
  { id: 'hook',       label: 'Hook reviewed',                        checked: false },
  { id: 'script',     label: 'Script outline reviewed',              checked: false },
  { id: 'veo',        label: 'Veo prompt reviewed',                  checked: false },
  { id: 'video',      label: 'Video preview checked',                checked: false },
  { id: 'instagram',  label: 'Instagram caption checked',            checked: false },
  { id: 'tiktok',     label: 'TikTok caption checked',               checked: false },
  { id: 'youtube',    label: 'YouTube Shorts caption checked',       checked: false },
  { id: 'facebook',   label: 'Facebook caption checked',             checked: false },
  { id: 'hashtags',   label: 'Hashtags checked',                     checked: false },
  { id: 'cta',        label: 'CTA checked',                          checked: false },
  { id: 'client_fb',  label: 'Client feedback handled (if any)',     checked: false },
];

export interface FeedbackEntry {
  id: string;
  date: string;
  source: 'internal' | 'client';
  text: string;
  actionTaken?: 'saved' | 'regenerate_captions' | 'regenerate_all';
}

// ─── Version history ────────────────────────────────────────────────────────

export interface ContentVersion {
  version: number;
  createdAt: string;
  topic: string;
  hook: string;
  script_outline: string;
  target_length_seconds: number;
  veoPrompt: string;
  negativePrompt: string;
  captions: Captions | null;
  feedbackNote?: string;
  styleUsed?: string;
}

// ─── Prompt analysis ────────────────────────────────────────────────────────

export interface PromptScores {
  visual_detail: number;
  camera_direction: number;
  lighting: number;
  motion: number;
  scene_consistency: number;
  prompt_clarity: number;
  overall: number;
}

export interface PromptAnalysis {
  scores: PromptScores;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
}

// ─── Shot breakdown ─────────────────────────────────────────────────────────

export interface Shot {
  number: number;
  scene: string;
  camera_movement: string;
  lighting: string;
  subject: string;
  action: string;
  transition: string;
  duration_estimate: string;
}

// ─── Video metadata ─────────────────────────────────────────────────────────

export interface VideoMetadata {
  filename: string;
  sizeBytes: number;
  durationSeconds: number;
  width: number;
  height: number;
  aspectRatio: string;
  orientation: 'portrait' | 'landscape' | 'square';
  estimatedBitrate?: number;
}

// ─── AI video review ────────────────────────────────────────────────────────

export interface VideoReviewScores {
  hook_match: number;
  story_match: number;
  visual_appeal: number;
  marketing_quality: number;
  viewer_retention: number;
  overall: number;
}

export interface VideoReview {
  scores: VideoReviewScores;
  strengths: string[];
  suggestions: string[];
  recommend_posting: boolean;
}

// ─── SEO ────────────────────────────────────────────────────────────────────

export interface SEOContent {
  filename_suggestion: string;
  youtube_title: string;
  youtube_description: string;
  search_keywords: string[];
  hashtags: string[];
  alt_text: string;
  meta_description: string;
}

// ─── Workflow assistant progress ─────────────────────────────────────────────

export interface WorkflowProgress {
  idea_generated: boolean;
  prompt_generated: boolean;
  prompt_copied: boolean;
  google_flow_opened: boolean;
  video_confirmed_generated: boolean;
  video_confirmed_downloaded: boolean;
  video_uploaded: boolean;
  captions_generated: boolean;
}

export const DEFAULT_WORKFLOW_PROGRESS: WorkflowProgress = {
  idea_generated:            false,
  prompt_generated:          false,
  prompt_copied:             false,
  google_flow_opened:        false,
  video_confirmed_generated: false,
  video_confirmed_downloaded:false,
  video_uploaded:            false,
  captions_generated:        false,
};

// ─── Project (localStorage) ──────────────────────────────────────────────────

export interface Project {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  status: ReviewStatus;
  niche: string;
  versions: ContentVersion[];
  currentVersionIndex: number;
  feedbackHistory: FeedbackEntry[];
  negativePrompt: string;
  shotBreakdown: Shot[];
  promptAnalysis: PromptAnalysis | null;
  videoMetadata: VideoMetadata | null;
  videoReview: VideoReview | null;
  seoContent: SEOContent | null;
  reviewChecklist: ReviewChecklistItem[];
  thumbnailDataUrl: string | null;
  workflowProgress: WorkflowProgress;
  scheduledFor: string | null;
  // Employee extension fields
  activityLog: ActivityEvent[];
  promptVariants: PromptVariants | null;
  youtubeMetadata: YouTubeMetadata | null;
  youtubeUpload: YouTubeUploadState;
  employeeStatus: EmployeeStatus;
  isPinned: boolean;
  isArchived: boolean;
  hookAnalysis: string | null;
}

// ─── Schedule ────────────────────────────────────────────────────────────────

export interface ScheduledItem {
  id: string;
  scheduledFor: string;
  topic: string;
  niche: string;
  captions: Captions;
  videoFilename: string | null;
  posted: boolean;
  createdAt: string;
}

// ─── App navigation ──────────────────────────────────────────────────────────

export type AppStep =
  | 'project_library'
  | 'niche_input'
  | 'idea_ready'
  | 'veo_workspace'
  | 'video_processing'
  | 'browser_tools'
  | 'seo_generation'
  | 'captions_ready'
  | 'review'
  | 'client_export'
  | 'publish'
  | 'schedule'
  | 'employee_dashboard'
  | 'prompt_engineer'
  | 'youtube_specialist'
  | 'youtube_upload'
  | 'publishing_checklist'
  | 'analytics';

export const VEO_STYLES = [
  'Cinematic','Documentary','Hyper Realistic','Commercial','Luxury Brand',
  'Product Advertisement','Social Media Ad','Food Commercial','Travel',
  'Fitness','Fashion','Anime','Pixar Style','Drone Style','Vlog',
  'Slow Motion','Macro','Nature','Horror','Sci-Fi',
] as const;
export type VeoStyle = typeof VEO_STYLES[number];

// ─── AI Employee types ────────────────────────────────────────────────────────

export type EmployeeStatus =
  | 'idle'
  | 'thinking'
  | 'writing_idea'
  | 'generating_prompt'
  | 'generating_variants'
  | 'improving_prompt'
  | 'analyzing_prompt'
  | 'waiting_for_video'
  | 'reviewing_video'
  | 'generating_captions'
  | 'generating_seo'
  | 'preparing_youtube'
  | 'waiting_approval'
  | 'uploading'
  | 'scheduled'
  | 'published';

export const EMPLOYEE_MESSAGES: Record<EmployeeStatus, string> = {
  idle:                'Ready to start.',
  thinking:            'Thinking…',
  writing_idea:        'Writing your video idea…',
  generating_prompt:   'Generating Veo prompt…',
  generating_variants: 'Creating prompt variants…',
  improving_prompt:    'Improving prompt quality…',
  analyzing_prompt:    'Analysing prompt quality…',
  waiting_for_video:   'Waiting for your video from Google Flow…',
  reviewing_video:     'Reviewing uploaded video…',
  generating_captions: 'Writing platform captions…',
  generating_seo:      'Building SEO package…',
  preparing_youtube:   'Preparing YouTube upload package…',
  waiting_approval:    'Waiting for your approval…',
  uploading:           'Uploading to YouTube…',
  scheduled:           'Scheduled.',
  published:           'Published.',
};

// ─── Activity timeline ────────────────────────────────────────────────────────

export type ActivityEventType =
  | 'idea_generated'
  | 'prompt_generated'
  | 'prompt_optimized'
  | 'variants_generated'
  | 'prompt_style_applied'
  | 'prompt_scored'
  | 'negative_prompt_generated'
  | 'shots_generated'
  | 'video_uploaded'
  | 'video_reviewed'
  | 'captions_generated'
  | 'seo_generated'
  | 'youtube_metadata_generated'
  | 'feedback_imported'
  | 'status_changed'
  | 'version_restored'
  | 'thumbnail_captured'
  | 'youtube_authorized'
  | 'youtube_upload_started'
  | 'youtube_upload_complete'
  | 'youtube_scheduled'
  | 'checklist_approved'
  | 'project_created'
  | 'playwright_started'
  | 'playwright_success'
  | 'playwright_failed';

export interface ActivityEvent {
  id: string;
  timestamp: string;
  type: ActivityEventType;
  message: string;           // natural language — sounds like the employee speaking
  metadata?: Record<string, string | number | boolean>;
}

// ─── Prompt variants ──────────────────────────────────────────────────────────

export type PromptVariantKey = 'original' | 'optimized' | 'alternative' | 'creative' | 'safe';

export interface PromptVariant {
  key: PromptVariantKey;
  label: string;
  prompt: string;
  score?: number;
}

export interface PromptVariants {
  original: string;
  optimized: string;
  alternative: string;
  creative: string;
  safe: string;
  recommended: PromptVariantKey;
  reasoning: string;   // AI explanation of which is best and why
  comparison: string;  // AI explanation of the key differences
}

// ─── YouTube metadata ─────────────────────────────────────────────────────────

export interface YouTubeMetadata {
  title: string;
  description: string;
  tags: string[];
  hashtags: string[];
  category: string;
  categoryId: string;
  privacy: 'public' | 'private' | 'unlisted';
  thumbnailTitle: string;
  pinnedComment: string;
  cta: string;
  suggestedPublishTime: string;   // ISO string
  publishTimeReasoning: string;
}

// ─── YouTube upload ───────────────────────────────────────────────────────────

export type YouTubeUploadStatus =
  | 'not_started'
  | 'ready'
  | 'authorizing'
  | 'authorized'
  | 'uploading'
  | 'processing'
  | 'published'
  | 'scheduled'
  | 'failed';

export interface YouTubeUploadState {
  status: YouTubeUploadStatus;
  videoId?: string;
  videoUrl?: string;
  progress?: number;     // 0-100
  uploadedAt?: string;
  scheduledFor?: string;
  error?: string;
  isAuthorized: boolean;
}

// ─── Publishing checklist ──────────────────────────────────────────────────────

export interface PublishCheckItem {
  id: string;
  label: string;
  status: 'pass' | 'fail' | 'warning' | 'pending';
  detail?: string;
}

// ─── Extended Project (adds to existing) ─────────────────────────────────────

// These fields are merged INTO the existing Project interface via declaration merging.
// See projects.ts for the full object shape.
export interface ProjectExtension {
  activityLog: ActivityEvent[];
  promptVariants: PromptVariants | null;
  youtubeMetadata: YouTubeMetadata | null;
  youtubeUpload: YouTubeUploadState;
  employeeStatus: EmployeeStatus;
  isPinned: boolean;
  isArchived: boolean;
  hookAnalysis: string | null;  // AI hook feedback
}

// Patch Project with employee extension fields (merged at runtime by createProject)
declare module './types' {}

// Extend Project with all employee fields — applied by updating the interface
