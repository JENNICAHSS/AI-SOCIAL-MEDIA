// routes/youtube-ai.ts
// ─────────────────────────────────────────────────────────────────────────────
// AI-powered YouTube Specialist endpoints.
// All endpoints use Gemini — no paid YouTube API needed here.
// These ARE additive. Do not modify existing endpoints.
//
// Add to server.ts:
//   import youtubeAIRoutes from './routes/youtube-ai';
//   app.use('/api', youtubeAIRoutes);
// ─────────────────────────────────────────────────────────────────────────────

import { Router, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const router = Router();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
const MODEL = 'gemini-2.0-flash';

async function gemini(prompt: string): Promise<string> {
  const res = await ai.models.generateContent({ model: MODEL, contents: prompt });
  return res.text ?? '';
}

function parseJSON<T>(raw: string): T {
  const clean = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(clean) as T;
}

// ─── POST /api/generate-youtube-metadata ─────────────────────────────────────
// Full YouTube Shorts metadata package.
// Body: { idea: VideoIdea, captions: Captions, niche: string }
// Returns: YouTubeMetadata
router.post('/generate-youtube-metadata', async (req: Request, res: Response) => {
  try {
    const { idea, captions, niche } = req.body as {
      idea: { topic: string; hook: string; script_outline: string; target_length_seconds: number };
      captions: { instagram: string; tiktok: string };
      niche: string;
    };

    const now = new Date();
    const hour = now.getHours();

    const prompt = `
You are a YouTube Shorts specialist with deep expertise in growing channels through short-form video.

Generate a complete YouTube Shorts upload package for the following video.

Niche: ${niche}
Topic: ${idea.topic}
Hook: ${idea.hook}
Script: ${idea.script_outline}
Target length: ${idea.target_length_seconds} seconds
Current hour (24h): ${hour}

Return ONLY a JSON object (no markdown, no preamble):
{
  "title": "YouTube title — under 70 characters, includes primary keyword, creates curiosity",
  "description": "YouTube description 200-300 words. First 2 lines are hooks. Include keywords naturally. Add 3-5 relevant links as placeholder text. End with CTA.",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5", "tag6", "tag7", "tag8", "tag9", "tag10"],
  "hashtags": ["#hashtag1", "#hashtag2", "#hashtag3", "#hashtag4", "#hashtag5"],
  "category": "Entertainment",
  "categoryId": "24",
  "privacy": "public",
  "thumbnailTitle": "Short punchy text for thumbnail overlay — max 5 words, high contrast",
  "pinnedComment": "Pinned comment text to boost engagement — add question or CTA",
  "cta": "Strong call to action to use at end of video — max 10 words",
  "suggestedPublishTime": "${now.toISOString().split('T')[0]}T18:00:00",
  "publishTimeReasoning": "Explanation of why this publish time was chosen based on typical YouTube Shorts performance patterns for this niche"
}

YouTube categoryIds: 1=Film&Animation, 2=Autos, 10=Music, 15=Pets, 17=Sports, 19=Travel, 20=Gaming, 22=People&Blogs, 23=Comedy, 24=Entertainment, 25=News, 26=HowTo, 27=Education, 28=Science, 29=Nonprofits

Choose the most appropriate categoryId for this niche.
For suggestedPublishTime: typically 6 PM local time performs well, but adjust based on niche (fitness = morning, entertainment = evening, education = afternoon).
`.trim();

    const raw = await gemini(prompt);
    const result = parseJSON(raw);
    res.json(result);
  } catch (err) {
    console.error('/api/generate-youtube-metadata error:', err);
    res.status(500).json({ error: 'Failed to generate YouTube metadata' });
  }
});

// ─── POST /api/generate-prompt-variants ──────────────────────────────────────
// Generates 5 prompt variants from the same idea.
// Body: { idea: VideoIdea, veoPrompt: string }
// Returns: { original, optimized, alternative, creative, safe, recommended, reasoning, comparison }
router.post('/generate-prompt-variants', async (req: Request, res: Response) => {
  try {
    const { idea, veoPrompt } = req.body as {
      idea: { topic: string; hook: string; script_outline: string; target_length_seconds: number };
      veoPrompt: string;
    };

    const prompt = `
You are a master Veo video prompt engineer who creates 5 distinct versions of every prompt.

Original prompt provided:
"""
${veoPrompt}
"""

Topic: ${idea.topic}
Hook: ${idea.hook}
Script: ${idea.script_outline}

Generate 5 prompt variants for this content. Each should be a complete, standalone Veo prompt.

Return ONLY a JSON object (no markdown):
{
  "original": "${veoPrompt.replace(/"/g, "'")}",
  "optimized": "Improved version of the original — better camera directions, more precise lighting, stronger visual language. Same topic and mood.",
  "alternative": "A completely different visual approach — different style, different perspective, same content goal.",
  "creative": "Bold, experimental, artistic — pushes the boundaries of visual storytelling for this topic.",
  "safe": "Conservative, clean, highly predictable output — prioritizes consistency over creativity.",
  "recommended": "optimized",
  "reasoning": "I recommend the optimized version because it preserves the original intent while adding precise camera directions and stronger lighting details that Veo responds well to.",
  "comparison": "The 5 variants range from conservative (safe) to experimental (creative). The optimized version adds specificity without risk. The alternative takes a fresh angle. The creative version is for when you want to stand out."
}

The "recommended" field must be one of: original, optimized, alternative, creative, safe.
Each variant should be 200-400 words. Be genuinely different between variants — don't just change a few words.
`.trim();

    const raw = await gemini(prompt);
    const result = parseJSON(raw);
    res.json(result);
  } catch (err) {
    console.error('/api/generate-prompt-variants error:', err);
    res.status(500).json({ error: 'Failed to generate prompt variants' });
  }
});

// ─── POST /api/analyze-hook ───────────────────────────────────────────────────
// Analyses a video hook for strength, clarity, and viewer retention.
// Body: { hook: string, topic: string, niche: string }
// Returns: { score, verdict, strengths, weaknesses, improved_hook, reasoning }
router.post('/analyze-hook', async (req: Request, res: Response) => {
  try {
    const { hook, topic, niche } = req.body as { hook: string; topic: string; niche: string };

    const prompt = `
You are a viral video hook specialist.

Analyse this video hook for: ${niche} / ${topic}

Hook: "${hook}"

Evaluate on: curiosity gap, emotional trigger, clarity, target audience fit, first-3-seconds retention.

Return ONLY JSON (no markdown):
{
  "score": <0-100>,
  "verdict": "Strong" | "Good" | "Weak" | "Poor",
  "strengths": ["strength 1", "strength 2"],
  "weaknesses": ["weakness 1"],
  "improved_hook": "A stronger version of this hook",
  "reasoning": "One sentence explaining the main issue or why it works."
}
`.trim();

    const raw = await gemini(prompt);
    const result = parseJSON(raw);
    res.json(result);
  } catch (err) {
    console.error('/api/analyze-hook error:', err);
    res.status(500).json({ error: 'Failed to analyze hook' });
  }
});

// ─── POST /api/employee-suggest ──────────────────────────────────────────────
// Returns a contextual AI suggestion for the next best action.
// Body: { context: string, projectState: object }
// Returns: { suggestion: string, confidence: 'high' | 'medium' | 'low', action?: string }
router.post('/employee-suggest', async (req: Request, res: Response) => {
  try {
    const { context, projectState } = req.body as { context: string; projectState: Record<string, unknown> };

    const prompt = `
You are an expert short-form video strategist acting as an AI employee.

Current project context:
${context}

Project state summary:
${JSON.stringify(projectState, null, 2).slice(0, 800)}

Give one short, specific, actionable suggestion in a professional employee voice.
Return ONLY JSON (no markdown):
{
  "suggestion": "One clear suggestion in first-person professional tone — max 2 sentences",
  "confidence": "high" | "medium" | "low",
  "action": "The specific action label, e.g. 'Optimize prompt' or 'Improve hook'"
}
`.trim();

    const raw = await gemini(prompt);
    const result = parseJSON(raw);
    res.json(result);
  } catch (err) {
    console.error('/api/employee-suggest error:', err);
    res.status(500).json({ error: 'Failed to get suggestion' });
  }
});

export default router;
