// routes/youtube-upload.ts
// ─────────────────────────────────────────────────────────────────────────────
// YouTube Data API v3 — OAuth authorization + video upload.
//
// ┌─────────────────────────────────────────────────────────────────────┐
// │  ACTION REQUIRED FROM USER BEFORE THIS MODULE WORKS                 │
// │                                                                     │
// │  Feature:    YouTube video upload                                   │
// │  Needed:     YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET            │
// │  Why:        YouTube requires OAuth 2.0 for all uploads.            │
// │              No workaround exists. This is Google's requirement.    │
// │                                                                     │
// │  How to get it (free, ~10 minutes):                                 │
// │  1. Go to https://console.cloud.google.com                          │
// │  2. Create a new project (or select existing)                       │
// │  3. Enable YouTube Data API v3                                      │
// │     (APIs & Services → Enable APIs → search YouTube Data API v3)   │
// │  4. Create OAuth 2.0 credentials                                    │
// │     (APIs & Services → Credentials → Create → OAuth client ID)     │
// │  5. Application type: Web application                               │
// │  6. Authorized redirect URIs: http://localhost:3001/api/youtube/callback │
// │  7. Copy Client ID and Client Secret                                │
// │  8. Add to .env.local:                                              │
// │       YOUTUBE_CLIENT_ID=your_client_id                              │
// │       YOUTUBE_CLIENT_SECRET=your_client_secret                      │
// │       YOUTUBE_REDIRECT_URI=http://localhost:3001/api/youtube/callback │
// │                                                                     │
// │  Cost: Free (YouTube Data API v3 has a free quota)                  │
// │  Can the app continue without this? Yes. All other features work.  │
// └─────────────────────────────────────────────────────────────────────┘
//
// Add to server.ts:
//   import youtubeUploadRoutes from './routes/youtube-upload';
//   app.use('/api/youtube', youtubeUploadRoutes);
// ─────────────────────────────────────────────────────────────────────────────

import { Router, Request, Response } from 'express';
import { createReadStream, statSync } from 'fs';
import https from 'https';
import path from 'path';

const router = Router();

const CLIENT_ID     = process.env.YOUTUBE_CLIENT_ID     || '';
const CLIENT_SECRET = process.env.YOUTUBE_CLIENT_SECRET || '';
const REDIRECT_URI  = process.env.YOUTUBE_REDIRECT_URI  || 'http://localhost:3001/api/youtube/callback';

// In-memory token store (single user, local tool only)
// For multi-user, replace with a proper database
let accessToken: string | null = null;
let refreshToken: string | null = null;
let tokenExpiry: number = 0;

const isConfigured = () => Boolean(CLIENT_ID && CLIENT_SECRET);

// ─── GET /api/youtube/status ─────────────────────────────────────────────────
router.get('/status', (_req: Request, res: Response) => {
  res.json({
    configured: isConfigured(),
    authorized: Boolean(accessToken && Date.now() < tokenExpiry),
    missingConfig: !isConfigured()
      ? ['YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET'].filter(k => !process.env[k])
      : [],
  });
});

// ─── GET /api/youtube/auth ────────────────────────────────────────────────────
// Initiates OAuth flow. Redirects the user's browser to Google consent screen.
router.get('/auth', (req: Request, res: Response) => {
  if (!isConfigured()) {
    res.status(501).json({
      error: 'YouTube upload not configured',
      message: 'Set YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET in your .env.local',
      setup_guide: 'https://console.cloud.google.com',
    });
    return;
  }

  const scope = [
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube',
  ].join(' ');

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', CLIENT_ID);
  authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', scope);
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('prompt', 'consent');

  res.redirect(authUrl.toString());
});

// ─── GET /api/youtube/callback ────────────────────────────────────────────────
// OAuth callback. Exchanges the code for access + refresh tokens.
router.get('/callback', async (req: Request, res: Response) => {
  const { code, error } = req.query as { code?: string; error?: string };

  if (error || !code) {
    res.redirect(`/?youtube_auth=failed&error=${error ?? 'no_code'}`);
    return;
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });

    const tokens = await tokenRes.json() as {
      access_token: string;
      refresh_token: string;
      expires_in: number;
      error?: string;
    };

    if (tokens.error) throw new Error(tokens.error);

    accessToken  = tokens.access_token;
    refreshToken = tokens.refresh_token;
    tokenExpiry  = Date.now() + (tokens.expires_in * 1000);

    res.redirect('/?youtube_auth=success');
  } catch (err) {
    console.error('YouTube OAuth callback error:', err);
    res.redirect(`/?youtube_auth=failed&error=token_exchange`);
  }
});

// ─── Helper: refresh token if expired ────────────────────────────────────────
async function ensureValidToken(): Promise<string> {
  if (accessToken && Date.now() < tokenExpiry - 60000) {
    return accessToken;
  }
  if (!refreshToken) throw new Error('Not authorized. Please connect YouTube first.');

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      grant_type: 'refresh_token',
    }),
  });

  const data = await res.json() as { access_token: string; expires_in: number; error?: string };
  if (data.error) throw new Error(`Token refresh failed: ${data.error}`);

  accessToken = data.access_token;
  tokenExpiry = Date.now() + (data.expires_in * 1000);
  return accessToken;
}

// ─── POST /api/youtube/upload ─────────────────────────────────────────────────
// Uploads a video to YouTube using the resumable upload API.
// Body: multipart/form-data with fields: videoPath (server path), metadata (JSON)
//
// NOTE: This endpoint expects the video file to already exist on the server.
// In a local tool setup, the user downloads from Google Flow, then this uploads it.
// The frontend sends the file path; the server reads and streams it to YouTube.
//
// For browser-originated uploads: use FormData with the file binary.
router.post('/upload', async (req: Request, res: Response) => {
  if (!isConfigured()) {
    res.status(501).json({
      error: 'YouTube upload not configured',
      required: ['YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET'],
    });
    return;
  }

  try {
    const token = await ensureValidToken();
    const { title, description, tags, categoryId, privacy, scheduledFor } = req.body as {
      title: string;
      description: string;
      tags: string[];
      categoryId: string;
      privacy: 'public' | 'private' | 'unlisted';
      scheduledFor?: string;
    };

    // Step 1: Initiate resumable upload session
    const metadata = {
      snippet: { title, description, tags, categoryId },
      status: {
        privacyStatus: scheduledFor ? 'private' : privacy,
        ...(scheduledFor ? { publishAt: scheduledFor } : {}),
      },
    };

    const initRes = await fetch(
      'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'X-Upload-Content-Type': 'video/*',
        },
        body: JSON.stringify(metadata),
      }
    );

    if (!initRes.ok) {
      const errText = await initRes.text();
      throw new Error(`YouTube initiation failed: ${errText}`);
    }

    const uploadUrl = initRes.headers.get('location');
    if (!uploadUrl) throw new Error('No upload URL returned from YouTube');

    // Return the upload URL for the client to stream the file directly
    // (avoids double transfer through our server for large files)
    res.json({
      uploadUrl,
      message: 'Resumable upload session created. Stream video binary to the upload URL.',
    });
  } catch (err) {
    console.error('/api/youtube/upload error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Upload initiation failed',
    });
  }
});

// ─── POST /api/youtube/schedule ──────────────────────────────────────────────
// Schedules an already-uploaded video for a future publish time.
// Body: { videoId: string, publishAt: string (ISO) }
router.post('/schedule', async (req: Request, res: Response) => {
  if (!isConfigured()) {
    res.status(501).json({ error: 'YouTube upload not configured' });
    return;
  }

  try {
    const token = await ensureValidToken();
    const { videoId, publishAt } = req.body as { videoId: string; publishAt: string };

    const updateRes = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=status`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: videoId,
          status: { privacyStatus: 'private', publishAt },
        }),
      }
    );

    if (!updateRes.ok) {
      const errText = await updateRes.text();
      throw new Error(`Schedule update failed: ${errText}`);
    }

    const data = await updateRes.json();
    res.json({ success: true, video: data });
  } catch (err) {
    console.error('/api/youtube/schedule error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Schedule failed' });
  }
});

// ─── POST /api/youtube/revoke ─────────────────────────────────────────────────
// Revokes stored tokens and disconnects YouTube.
router.post('/revoke', async (_req: Request, res: Response) => {
  if (accessToken) {
    try {
      await fetch(`https://oauth2.googleapis.com/revoke?token=${accessToken}`, { method: 'POST' });
    } catch { /* ignore */ }
  }
  accessToken = null;
  refreshToken = null;
  tokenExpiry = 0;
  res.json({ success: true });
});

export default router;
