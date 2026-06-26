export default function LimitationsPanel() {
  const automated = [
    'Idea generation (topic, hook, script outline, target length)',
    'Veo prompt generation with 20+ style variants',
    'Prompt quality scoring and auto-improvement via Gemini',
    'Negative prompt generation',
    '5-shot video breakdown',
    'Video metadata extraction (duration, resolution, aspect ratio)',
    'AI video frame review via Gemini Vision',
    'Browser platform previews (Instagram, TikTok, YouTube Shorts, Facebook)',
    'Thumbnail capture and AI title suggestions',
    'Full SEO package (title, description, keywords, hashtags, meta)',
    'Caption writing for 4 platforms',
    'Internal review workflow with 6 statuses',
    '12-item approval checklist',
    'Version history with compare and restore',
    'Client feedback import and regeneration',
    'HTML/JSON/copy/print client review export',
    'Workflow step tracker (browser localStorage)',
    'Local project library with open/delete/resume',
    'Posting schedule checklist (browser localStorage)',
  ];

  const manual = [
    {
      item: 'Generating the video in Google Flow or Google Vids',
      reason: 'Google does not provide a free public API for Veo video generation. This is a platform restriction, not a gap in this app.',
    },
    {
      item: 'Downloading the rendered video from Google',
      reason: 'Same platform restriction — the video must be downloaded manually from the browser.',
    },
    {
      item: 'Posting to Instagram, TikTok, and Facebook',
      reason: "Meta's developer app review alone typically takes 4–8 weeks. There is no free bypass. The app prepares ready-to-copy content instead.",
    },
    {
      item: 'YouTube auto-upload',
      reason: 'Requires a Google Cloud project and OAuth setup. A clearly-labelled scaffold is included in the Publish screen.',
    },
    {
      item: 'Sending client review by email or WhatsApp',
      reason: 'No free email or WhatsApp API is included. The app generates HTML/JSON/text exports you send yourself.',
    },
    {
      item: 'Cloud sync of projects and versions',
      reason: 'No database or login system. All data lives in browser localStorage only.',
    },
  ];

  const paidOnly = [
    { item: 'True end-to-end video automation (idea → posted)', api: 'Veo public API (not yet available)' },
    { item: 'Auto-send review emails to clients', api: 'SendGrid, Resend, or similar ($)' },
    { item: 'WhatsApp sending', api: 'WhatsApp Business API ($)' },
    { item: 'Client approval portal with login', api: 'Auth + database (Supabase, Firebase, etc.)' },
    { item: 'Real video editing (trim, composite, watermark)', api: 'FFmpeg cloud or similar ($)' },
    { item: 'Team accounts and multi-user sync', api: 'Backend + database ($)' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Transparency</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Free Video Automation — Limitations</h2>
      </div>

      {/* Automated */}
      <section>
        <p className="text-xs uppercase tracking-widest font-semibold text-black mb-3">
          ✅ Fully automated (free — runs in this app)
        </p>
        <ul className="space-y-1.5">
          {automated.map((item, i) => (
            <li key={i} className="flex gap-2 text-sm text-gray-700">
              <span className="text-black mt-0.5 flex-shrink-0">✓</span>
              {item}
            </li>
          ))}
        </ul>
      </section>

      {/* Manual */}
      <section>
        <p className="text-xs uppercase tracking-widest font-semibold text-black mb-3">
          ✗ Manual steps (and exactly why)
        </p>
        <div className="space-y-3">
          {manual.map((entry, i) => (
            <div key={i} className="border-l-2 border-gray-300 pl-3">
              <p className="text-sm font-medium text-black">{entry.item}</p>
              <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{entry.reason}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Paid only */}
      <section>
        <p className="text-xs uppercase tracking-widest font-semibold text-black mb-3">
          💳 Would require a paid API / service
        </p>
        <div className="divide-y divide-gray-100 border border-gray-200">
          {paidOnly.map((entry, i) => (
            <div key={i} className="flex items-start justify-between gap-4 px-4 py-3">
              <p className="text-xs text-gray-700">{entry.item}</p>
              <span className="text-xs text-gray-400 flex-shrink-0 text-right">{entry.api}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Browser storage note */}
      <div className="border-l-2 border-black bg-gray-50 px-4 py-3">
        <p className="text-xs uppercase tracking-widest font-semibold text-black mb-1">Browser storage</p>
        <p className="text-sm text-gray-700 leading-relaxed">
          Projects, versions, feedback history, workflow progress, and the posting schedule are all stored in your
          browser's <code className="bg-gray-200 px-1 text-xs">localStorage</code>. They are private to your device
          and browser profile. Clearing browser data will remove them. There is no server-side backup.
        </p>
      </div>
    </div>
  );
}
