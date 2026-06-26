// routes/playwright-automation.ts
// ─────────────────────────────────────────────────────────────────────────────
// EXPERIMENTAL: Google Flow automation via Playwright.
//
// ┌─────────────────────────────────────────────────────────────────────┐
// │  IMPORTANT — READ BEFORE ENABLING                                   │
// │                                                                     │
// │  This feature uses Playwright to control a real browser.            │
// │  It is NOT an official Google API.                                  │
// │  It may stop working at any time if Google changes the Flow UI.     │
// │  Use at your own risk.                                              │
// │                                                                     │
// │  SETUP REQUIRED (one-time):                                         │
// │  1. npm install playwright                                          │
// │  2. npx playwright install chromium                                 │
// │     (downloads ~150MB Chromium browser)                             │
// │  3. Ensure you are logged into Google in the Playwright browser     │
// │     (first run will open an interactive window for login)           │
// │  4. Set PLAYWRIGHT_ENABLED=true in .env.local                       │
// │                                                                     │
// │  Cost: Free                                                         │
// │  Time to set up: ~5 minutes                                         │
// └─────────────────────────────────────────────────────────────────────┘
//
// Add to server.ts:
//   import playwrightRoutes from './routes/playwright-automation';
//   app.use('/api/playwright', playwrightRoutes);
// ─────────────────────────────────────────────────────────────────────────────

import { Router, Request, Response } from 'express';
import path from 'path';
import { existsSync, mkdirSync } from 'fs';

const router = Router();
const ENABLED = process.env.PLAYWRIGHT_ENABLED === 'true';
const GOOGLE_FLOW_URL = 'https://labs.google/flow/generate';
const SESSION_DIR = path.join(process.cwd(), '.playwright-session');
const OUTPUT_DIR = path.join(process.cwd(), 'generated-videos');

// Ensure output directory exists
if (!existsSync(OUTPUT_DIR)) mkdirSync(OUTPUT_DIR, { recursive: true });

// Status tracking (in-memory, single user)
let automationStatus: {
  running: boolean;
  step: string;
  progress: number;
  error: string | null;
  outputPath: string | null;
} = {
  running: false,
  step: 'idle',
  progress: 0,
  error: null,
  outputPath: null,
};

// ─── GET /api/playwright/status ──────────────────────────────────────────────
router.get('/status', (_req: Request, res: Response) => {
  res.json({
    enabled: ENABLED,
    configured: ENABLED,
    ...automationStatus,
    disclaimer: 'EXPERIMENTAL: This uses Playwright browser automation, not an official Google API. May break if Google changes the Flow UI.',
  });
});

// ─── POST /api/playwright/generate ───────────────────────────────────────────
// Attempts to automate Google Flow prompt → video generation.
// Body: { prompt: string, projectId: string }
router.post('/generate', async (req: Request, res: Response) => {
  if (!ENABLED) {
    res.status(200).json({
      success: false,
      manual_fallback: true,
      message: 'Playwright automation is disabled. Set PLAYWRIGHT_ENABLED=true in .env.local and run: npx playwright install chromium',
      manual_url: GOOGLE_FLOW_URL,
      setup_steps: [
        'npm install playwright',
        'npx playwright install chromium',
        'Add PLAYWRIGHT_ENABLED=true to .env.local',
        'Restart your server',
      ],
    });
    return;
  }

  if (automationStatus.running) {
    res.status(409).json({ error: 'Automation already running', status: automationStatus });
    return;
  }

  const { prompt, projectId } = req.body as { prompt: string; projectId: string };

  // Start automation in background
  automationStatus = { running: true, step: 'Launching browser…', progress: 5, error: null, outputPath: null };

  // Respond immediately — client polls /status for progress
  res.json({ success: true, message: 'Automation started. Poll /api/playwright/status for progress.', status: automationStatus });

  // Run automation asynchronously
  runPlaywrightAutomation(prompt, projectId).catch((err) => {
    console.error('Playwright automation error:', err);
    automationStatus = {
      running: false,
      step: 'failed',
      progress: 0,
      error: err instanceof Error ? err.message : 'Unknown error',
      outputPath: null,
    };
  });
});

// ─── GET /api/playwright/cancel ──────────────────────────────────────────────
router.post('/cancel', (_req: Request, res: Response) => {
  automationStatus = { running: false, step: 'cancelled', progress: 0, error: 'Cancelled by user', outputPath: null };
  res.json({ success: true });
});

// ─── Playwright automation logic ──────────────────────────────────────────────
async function runPlaywrightAutomation(prompt: string, projectId: string): Promise<void> {
  // Dynamically import playwright so the module doesn't fail if playwright isn't installed
  let chromium: import('playwright').BrowserType;
  try {
    const pw = await import('playwright');
    chromium = pw.chromium;
  } catch {
    throw new Error(
      'Playwright is not installed. Run: npm install playwright && npx playwright install chromium'
    );
  }

  const outputPath = path.join(OUTPUT_DIR, `${projectId}-${Date.now()}.mp4`);

  try {
    // ── Step 1: Launch browser with persistent session ─────────────────────
    updateStatus('Launching browser…', 10);

    const browser = await chromium.launchPersistentContext(SESSION_DIR, {
      headless: false, // Headed so user can log in if needed
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();

    // ── Step 2: Navigate to Google Flow ───────────────────────────────────
    updateStatus('Opening Google Flow…', 20);
    await page.goto(GOOGLE_FLOW_URL, { waitUntil: 'networkidle', timeout: 30000 });

    // Check if logged in
    const needsLogin = await page.locator('text=Sign in').count() > 0;
    if (needsLogin) {
      updateStatus('Waiting for Google login (check the browser window)…', 25);
      await page.waitForSelector('[aria-label="Prompt"], textarea', { timeout: 120000 });
    }

    // ── Step 3: Find and fill the prompt ──────────────────────────────────
    updateStatus('Pasting prompt into Google Flow…', 40);

    // NOTE: These selectors are based on Flow's UI at time of writing.
    // They may break if Google updates the interface.
    const promptInput = await page.locator(
      'textarea, [placeholder*="prompt"], [aria-label*="prompt"], [data-testid*="prompt"]'
    ).first();

    await promptInput.click();
    await promptInput.fill(prompt);

    // ── Step 4: Click generate ─────────────────────────────────────────────
    updateStatus('Starting video generation in Google Flow…', 55);

    // Try to find the generate button
    const generateBtn = await page.locator(
      'button:has-text("Generate"), button:has-text("Create"), button[aria-label*="Generate"]'
    ).first();
    await generateBtn.click();

    // ── Step 5: Wait for video generation ─────────────────────────────────
    updateStatus('Waiting for Google Flow to generate your video… (this takes 1-3 minutes)', 60);

    // Wait for video element or download button to appear
    try {
      await page.waitForSelector(
        'video[src], a[download], button:has-text("Download")',
        { timeout: 180000 } // 3 minute max wait
      );
    } catch {
      throw new Error(
        'Video generation timed out after 3 minutes. ' +
        'Google Flow may be slow or the UI has changed. ' +
        'Please generate manually at labs.google/flow'
      );
    }

    // ── Step 6: Attempt download ───────────────────────────────────────────
    updateStatus('Downloading generated video…', 80);

    // Set up download handler
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 30000 }),
      page.locator('a[download], button:has-text("Download")').first().click(),
    ]);

    await download.saveAs(outputPath);

    // ── Step 7: Close browser ──────────────────────────────────────────────
    await browser.close();

    updateStatus('Complete', 100);
    automationStatus = {
      running: false,
      step: 'complete',
      progress: 100,
      error: null,
      outputPath,
    };
  } catch (err) {
    // Gracefully fall back — don't leave the workflow stuck
    const message = err instanceof Error ? err.message : 'Unknown error';
    automationStatus = {
      running: false,
      step: 'failed',
      progress: 0,
      error: `${message}. Switching to manual mode — please generate in Google Flow and upload here.`,
      outputPath: null,
    };
  }
}

function updateStatus(step: string, progress: number) {
  automationStatus = { ...automationStatus, step, progress };
}

export default router;
