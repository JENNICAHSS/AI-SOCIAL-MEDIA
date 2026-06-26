# AutoReel Studio v2

Short-form video planning tool powered by Gemini. 100% free — no paid APIs, no database, no login.

---

## What is fully automated

| Feature | How |
|---|---|
| Video idea generation | Gemini `/api/generate-idea` |
| Veo prompt generation | Gemini `/api/generate-veo-prompt` |
| Veo prompt quality scoring | Gemini `/api/analyze-prompt` |
| Prompt auto-improvement | Gemini `/api/improve-prompt` |
| Prompt style variants (20 styles) | Gemini `/api/generate-veo-style` |
| Negative prompt generation | Gemini `/api/generate-negative-prompt` |
| 5-shot video breakdown | Gemini `/api/generate-shot-breakdown` |
| Video metadata extraction | Browser HTMLVideoElement API |
| AI video frame review (scores) | Gemini `/api/review-video-frame` (1 JPEG frame) |
| Platform previews (Instagram/TikTok/YouTube/Facebook) | CSS/canvas, browser only |
| Thumbnail capture and download | Browser canvas API |
| AI thumbnail title suggestions | Gemini `/api/generate-thumbnail-title` |
| Full SEO package (8 fields) | Gemini `/api/generate-seo` |
| Caption writing (4 platforms) | Gemini `/api/generate-captions` |
| Internal review workflow (6 statuses) | Browser localStorage |
| Approval checklist (12 items) | Browser localStorage |
| Version history + compare + restore | Browser localStorage |
| Client feedback import + regeneration | Gemini + localStorage |
| Client review export (HTML/JSON/copy/print) | Browser Blob/clipboard/print APIs |
| Workflow step tracker | Browser localStorage |
| Project library (open/save/delete) | Browser localStorage |
| Posting schedule checklist | Browser localStorage |

---

## What requires one manual step (and exactly why)

| Step | Why it's manual |
|---|---|
| Generating the video in Google Flow/Vids | Google has no free public API for Veo video generation. This is a platform restriction outside this app's control. |
| Downloading the rendered video | Same restriction — must download from the browser manually. |
| Posting to Instagram, TikTok, Facebook | Meta's developer app review takes 4–8 weeks minimum. No bypass exists for free. |
| YouTube upload | Requires your own Google Cloud project + OAuth setup (scaffold included, see `PublishScreen.tsx`). |
| Sending client review file | No free email/WhatsApp API included. App generates HTML/JSON/text for manual send. |

---

## What would require a paid API

| Feature | Paid option |
|---|---|
| True end-to-end video automation | Veo API (not yet publicly available) |
| Auto-email to client | SendGrid, Resend, Postmark |
| WhatsApp sending | WhatsApp Business API |
| Client approval portal with login | Supabase, Firebase, Auth.js + DB |
| Server-side video editing | FFmpeg cloud, Cloudinary, Mux |
| Team accounts + cloud sync | Backend + database |

---

## How browser storage works

This app uses `localStorage` only. No data is sent to any server except Gemini API text calls.

- **Projects, versions, feedback history**: saved on every change
- **Workflow progress**: saved per project
- **Posting schedule**: saved to `autoreel_schedule` key
- **Video file**: stored as a browser Blob URL — never uploaded
- **Thumbnails**: stored as base64 data URLs in project objects

**Clearing browser data will delete all projects and history.** Export using the JSON export in Client Review if you need a backup.

---

## Setup

### 1. Prerequisites
- Node.js 18+
- A Gemini API key from https://aistudio.google.com/app/apikey

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment
```bash
cp .env.example .env.local
# Edit .env.local and set GEMINI_API_KEY=your_key_here
```

### 4. Add new server routes to server.ts
At the bottom of your `server.ts`, add:
```typescript
import videoRoutes from './routes/video-automation';
app.use('/api', videoRoutes);
```

### 5. Run locally
```bash
npm run dev
```
App runs at `http://localhost:5173`. API proxy forwards `/api/*` to your Express server (default: port 3001 — check `vite.config.ts`).

### 6. Build for production
```bash
npm run build
```
Output is in `dist/`. Requires a Node.js host (not GitHub Pages — server.ts must run).

---

## API endpoint reference

### Existing (unchanged)
- `POST /api/generate-idea` → `{ topic, hook, script_outline, target_length_seconds }`
- `POST /api/generate-veo-prompt` → `{ prompt: string }`
- `POST /api/generate-captions` → `{ instagram, tiktok, youtube_shorts, facebook }`

### New (in routes/video-automation.ts)
- `POST /api/generate-veo-style` — regenerates Veo prompt with a named visual style
- `POST /api/analyze-prompt` — scores prompt on 7 dimensions (0–100 each)
- `POST /api/generate-negative-prompt` — generates negative prompt + items list
- `POST /api/generate-shot-breakdown` — returns 5 detailed shots
- `POST /api/review-video-frame` — AI review of single JPEG frame (base64 input)
- `POST /api/improve-prompt` — regenerates prompt addressing identified weaknesses
- `POST /api/generate-seo` — returns 8-field SEO package
- `POST /api/generate-thumbnail-title` — AI title suggestions from thumbnail frame

---

## Source file map

```
src/
  types.ts                         Shared TypeScript types (extended v2)
  App.tsx                          Root state + step router
  lib/
    projects.ts                    localStorage CRUD for projects
  components/
    ProjectLibrary.tsx             Browse/open/delete saved projects
    WorkflowAssistant.tsx          8-step tracker (localStorage-persisted)
    LimitationsPanel.tsx           Honest limitations list
    video/
      VeoWorkspace.tsx             Prompt editor + styles + analyzer + negative + shots
      VideoProcessing.tsx          Smart upload + metadata + AI video review
      BrowserTools.tsx             Platform previews + thumbnail generator
      SEOGenerator.tsx             Full SEO package
    review/
      ReviewHub.tsx                6-status workflow + tab container
      ApprovalChecklist.tsx        12-item gate before approval
      VersionHistory.tsx           Compare and restore versions
      FeedbackImport.tsx           Paste client feedback + regeneration
      ClientReview.tsx             HTML/JSON/copy/print export
routes/
  video-automation.ts              All new Gemini endpoints (additive only)
```

---

## Free Review Workflow

### Internal approval flow
1. Generate idea → Veo prompt → video → captions
2. Switch to Review tab → Submit for internal review
3. Complete 12-item approval checklist
4. Approve or Request Changes
5. If changes requested: paste feedback → regenerate

### Manual client review
1. Open Client Review from the Review screen
2. Download HTML file or copy text summary
3. Send to client by email or WhatsApp yourself
4. When client replies: paste feedback in Import Feedback tab
5. Regenerate captions-only or full idea + captions

### Not included (free)
- Automatic email to client
- Client login portal
- Cloud approval links
- Team accounts / database sync
- WhatsApp API
- Push notifications
