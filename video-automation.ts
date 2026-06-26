// routes/video-automation.ts
// ─────────────────────────────────────────────────────────────────────────────
// NEW endpoints for the Video Automation Module upgrade.
// These are ADDITIVE — do not modify any existing endpoints.
//
// HOW TO ADD TO YOUR server.ts:
//   import videoRoutes from './routes/video-automation';
//   app.use('/api', videoRoutes);          // ← add this line after your existing routes
//
// All endpoints call Gemini using the same @google/genai library already present.
// Ensure GEMINI_API_KEY is set in your .env.local before running.
// ─────────────────────────────────────────────────────────────────────────────

import { Router, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const router = Router();

// Initialise Gemini using the same env var as the existing server
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
const MODEL = 'gemini-2.0-flash';

// Helper: call Gemini with a text prompt, return the text response
async function geminiText(prompt: string): Promise<string> {
  const res = await ai.models.generateContent({ model: MODEL, contents: prompt });
  return res.text ?? '';
}

// Helper: call Gemini with an image frame + text, return text response
// imageBase64 should be a JPEG base64 string (no data URI prefix)
async function geminiWithImage(base64: string, prompt: string): Promise<string> {
  const res = await ai.models.generateContent({
    model: MODEL,
    contents: [
      {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: base64 } },
          { text: prompt },
        ],
      },
    ],
  });
  return res.text ?? '';
}

// Helper: parse JSON from Gemini response (strips markdown fences if present)
function parseJSON<T>(raw: string): T {
  const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleaned) as T;
}

// ─── POST /api/generate-veo-style ────────────────────────────────────────────
// Regenerates ONLY the Veo prompt with a specific visual style.
// Body: { idea: VideoIdea, style: string }
// Returns: { prompt: string }
router.post('/generate-veo-style', async (req: Request, res: Response) => {
  try {
    const { idea, style } = req.body as {
      idea: { topic: string; hook: string; script_outline: string; target_length_seconds: number };
      style: string;
    };
    const prompt = `
You are an expert AI video director specialising in ${style} style video production.

Generate a highly detailed Veo video prompt for the following content idea, in a ${style} visual style.
Do NOT change the idea. Only apply the ${style} aesthetic to the prompt.

IDEA:
Topic: ${idea.topic}
Hook: ${idea.hook}
Script outline: ${idea.script_outline}
Target length: ${idea.target_length_seconds} seconds

Rules:
- Describe cinematography, lighting, colour palette, camera movements specific to ${style} style
- Include atmosphere and mood appropriate for ${style}
- Be specific with lens choices, shot types, transitions
- Output only the Veo prompt text, no preamble or explanation
- Aim for 300-500 words
`.trim();

    const text = await geminiText(prompt);
    res.json({ prompt: text });
  } catch (err) {
    console.error('/api/generate-veo-style error:', err);
    res.status(500).json({ error: 'Failed to generate styled prompt' });
  }
});

// ─── POST /api/analyze-prompt ─────────────────────────────────────────────
// Asks Gemini to evaluate a Veo prompt and score it on 7 dimensions.
// Body: { prompt: string, idea: VideoIdea }
// Returns: { scores: PromptScores, strengths: string[], weaknesses: string[], suggestions: string[] }
router.post('/analyze-prompt', async (req: Request, res: Response) => {
  try {
    const { prompt, idea } = req.body as { prompt: string; idea: { topic: string } };
    const evalPrompt = `
You are a professional AI video prompt evaluator for Veo / Google Flow.

Evaluate the following video prompt for the topic: "${idea.topic}"

PROMPT TO EVALUATE:
"""
${prompt}
"""

Return ONLY a JSON object (no markdown, no explanation) with this exact structure:
{
  "scores": {
    "visual_detail": <0-100>,
    "camera_direction": <0-100>,
    "lighting": <0-100>,
    "motion": <0-100>,
    "scene_consistency": <0-100>,
    "prompt_clarity": <0-100>,
    "overall": <0-100>
  },
  "strengths": ["string1", "string2", "string3"],
  "weaknesses": ["string1", "string2"],
  "suggestions": ["string1", "string2", "string3"]
}
`.trim();

    const raw = await geminiText(evalPrompt);
    const analysis = parseJSON(raw);
    res.json(analysis);
  } catch (err) {
    console.error('/api/analyze-prompt error:', err);
    res.status(500).json({ error: 'Failed to analyze prompt' });
  }
});

// ─── POST /api/generate-negative-prompt ──────────────────────────────────────
// Generates a professional negative prompt for Veo based on the idea + style.
// Body: { idea: VideoIdea, style?: string }
// Returns: { negative_prompt: string, items: string[] }
router.post('/generate-negative-prompt', async (req: Request, res: Response) => {
  try {
    const { idea, style } = req.body as {
      idea: { topic: string; hook: string };
      style?: string;
    };
    const prompt = `
You are a professional AI video director working with Google Veo.

Generate a comprehensive negative prompt for the following video.
Topic: ${idea.topic}
Hook: ${idea.hook}
${style ? `Style: ${style}` : ''}

The negative prompt should list everything to AVOID in the generated video.
Return ONLY a JSON object (no markdown) with this exact structure:
{
  "negative_prompt": "blurry footage, watermark, distorted faces, extra limbs, ...",
  "items": [
    "blurry or out-of-focus footage",
    "visible watermarks or logos",
    "distorted faces or anatomy",
    "extra or missing limbs",
    "text artifacts",
    "low resolution output",
    "overexposed or blown-out lighting",
    "inconsistent shadows",
    "shaky unintentional camera movement",
    "poor color grading"
  ]
}

Tailor the negative prompt to the topic and style. Include 10-15 specific items.
`.trim();

    const raw = await geminiText(prompt);
    const result = parseJSON(raw);
    res.json(result);
  } catch (err) {
    console.error('/api/generate-negative-prompt error:', err);
    res.status(500).json({ error: 'Failed to generate negative prompt' });
  }
});

// ─── POST /api/generate-shot-breakdown ───────────────────────────────────────
// Generates a 5-shot breakdown from the idea and Veo prompt.
// Body: { idea: VideoIdea, veoPrompt: string }
// Returns: { shots: Shot[] }
router.post('/generate-shot-breakdown', async (req: Request, res: Response) => {
  try {
    const { idea, veoPrompt } = req.body as {
      idea: { topic: string; hook: string; script_outline: string; target_length_seconds: number };
      veoPrompt: string;
    };
    const prompt = `
You are a professional video director and storyboard artist.

Break down the following video concept into exactly 5 shots.
The shots should collectively recreate the full idea within ${idea.target_length_seconds} seconds.

Topic: ${idea.topic}
Hook: ${idea.hook}
Script: ${idea.script_outline}
Veo Prompt excerpt: ${veoPrompt.slice(0, 400)}

Return ONLY a JSON object (no markdown, no explanation) with this exact structure:
{
  "shots": [
    {
      "number": 1,
      "scene": "Description of the scene setting",
      "camera_movement": "e.g. Slow push in, static, pan left",
      "lighting": "e.g. Golden hour, soft box, natural",
      "subject": "Who or what is the main subject",
      "action": "What is happening in this shot",
      "transition": "e.g. Cut to, fade to, dissolve",
      "duration_estimate": "e.g. 3-4 seconds"
    }
  ]
}

Make all 5 shots feel cohesive and purposeful for a short-form video.
`.trim();

    const raw = await geminiText(prompt);
    const result = parseJSON(raw);
    res.json(result);
  } catch (err) {
    console.error('/api/generate-shot-breakdown error:', err);
    res.status(500).json({ error: 'Failed to generate shot breakdown' });
  }
});

// ─── POST /api/review-video-frame ────────────────────────────────────────────
// Gemini analyses a captured video frame and scores the video against the idea.
// Body: { frameBase64: string, topic: string, hook: string, script_outline: string }
// Returns: { scores: VideoReviewScores, strengths: string[], suggestions: string[], recommend_posting: boolean }
//
// NOTE: This endpoint receives a single JPEG frame captured client-side via canvas.
// Gemini cannot receive actual video files — only images.
// The review is therefore based on one representative frame + the idea context.
router.post('/review-video-frame', async (req: Request, res: Response) => {
  try {
    const { frameBase64, topic, hook, script_outline } = req.body as {
      frameBase64: string;
      topic: string;
      hook: string;
      script_outline: string;
    };

    const prompt = `
You are an expert social media video strategist reviewing a short-form video for posting.

You are looking at a representative frame from the video.

The intended content:
- Topic: ${topic}
- Hook: ${hook}
- Script: ${script_outline}

Based on this frame and the intended content description, evaluate the video and return ONLY a JSON object (no markdown):
{
  "scores": {
    "hook_match": <0-100>,
    "story_match": <0-100>,
    "visual_appeal": <0-100>,
    "marketing_quality": <0-100>,
    "viewer_retention": <0-100>,
    "overall": <0-100>
  },
  "strengths": ["string1", "string2"],
  "suggestions": ["string1", "string2", "string3"],
  "recommend_posting": <true|false>
}

Be constructive and specific. Note any visual improvements that would increase engagement.
`.trim();

    const raw = await geminiWithImage(frameBase64, prompt);
    const result = parseJSON(raw);
    res.json(result);
  } catch (err) {
    console.error('/api/review-video-frame error:', err);
    res.status(500).json({ error: 'Failed to review video frame' });
  }
});

// ─── POST /api/improve-prompt ─────────────────────────────────────────────
// Regenerates a higher-quality prompt based on the analyzer's weaknesses.
// Body: { originalPrompt: string, idea: VideoIdea, weaknesses: string[], suggestions: string[] }
// Returns: { prompt: string }
router.post('/improve-prompt', async (req: Request, res: Response) => {
  try {
    const { originalPrompt, idea, weaknesses, suggestions } = req.body as {
      originalPrompt: string;
      idea: { topic: string; hook: string };
      weaknesses: string[];
      suggestions: string[];
    };
    const prompt = `
You are an expert Veo video prompt engineer.

Improve the following Veo prompt by addressing the identified weaknesses.

ORIGINAL PROMPT:
${originalPrompt}

TOPIC: ${idea.topic}
HOOK: ${idea.hook}

WEAKNESSES TO FIX:
${weaknesses.map((w, i) => `${i + 1}. ${w}`).join('\n')}

SUGGESTIONS TO APPLY:
${suggestions.map((s, i) => `${i + 1}. ${s}`).join('\n')}

Output ONLY the improved prompt text. Do not explain what you changed.
Keep the same topic and hook. Aim for an overall quality score above 90/100.
`.trim();

    const text = await geminiText(prompt);
    res.json({ prompt: text });
  } catch (err) {
    console.error('/api/improve-prompt error:', err);
    res.status(500).json({ error: 'Failed to improve prompt' });
  }
});

// ─── POST /api/generate-seo ───────────────────────────────────────────────
// Generates full SEO package for a content piece.
// Body: { idea: VideoIdea, captions: Captions }
// Returns: SEOContent
router.post('/generate-seo', async (req: Request, res: Response) => {
  try {
    const { idea, captions } = req.body as {
      idea: { topic: string; hook: string; script_outline: string };
      captions: { instagram: string; tiktok: string; youtube_shorts: string; facebook: string };
    };
    const prompt = `
You are an expert social media SEO strategist.

Generate a complete SEO package for the following short-form video content.

Topic: ${idea.topic}
Hook: ${idea.hook}
Script: ${idea.script_outline}

Return ONLY a JSON object (no markdown) with this exact structure:
{
  "filename_suggestion": "descriptive-kebab-case-filename-no-extension",
  "youtube_title": "Compelling YouTube title under 70 characters",
  "youtube_description": "Full YouTube description 150-300 words with keywords naturally placed",
  "search_keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5", "keyword6", "keyword7", "keyword8"],
  "hashtags": ["#hashtag1", "#hashtag2", "#hashtag3", "#hashtag4", "#hashtag5", "#hashtag6", "#hashtag7", "#hashtag8", "#hashtag9", "#hashtag10"],
  "alt_text": "Descriptive alt text for accessibility under 125 characters",
  "meta_description": "SEO meta description 150-160 characters"
}
`.trim();

    const raw = await geminiText(prompt);
    const result = parseJSON(raw);
    res.json(result);
  } catch (err) {
    console.error('/api/generate-seo error:', err);
    res.status(500).json({ error: 'Failed to generate SEO content' });
  }
});

// ─── POST /api/generate-thumbnail-title ──────────────────────────────────────
// Analyses a thumbnail frame and suggests click-worthy titles.
// Body: { frameBase64: string, topic: string }
// Returns: { titles: string[], overlay_suggestions: string[] }
router.post('/generate-thumbnail-title', async (req: Request, res: Response) => {
  try {
    const { frameBase64, topic } = req.body as { frameBase64: string; topic: string };
    const prompt = `
You are a YouTube thumbnail expert and click-through-rate specialist.

Look at this video frame and suggest thumbnail text overlays for the topic: "${topic}"

Return ONLY a JSON object (no markdown):
{
  "titles": [
    "Short punchy title option 1 (max 6 words)",
    "Short punchy title option 2 (max 6 words)",
    "Short punchy title option 3 (max 6 words)"
  ],
  "overlay_suggestions": [
    "What text should appear on the thumbnail and where",
    "Colour suggestions for the text overlay",
    "Any emoji or symbol that would boost CTR"
  ]
}
`.trim();

    const raw = await geminiWithImage(frameBase64, prompt);
    const result = parseJSON(raw);
    res.json(result);
  } catch (err) {
    console.error('/api/generate-thumbnail-title error:', err);
    res.status(500).json({ error: 'Failed to generate thumbnail titles' });
  }
});

export default router;
