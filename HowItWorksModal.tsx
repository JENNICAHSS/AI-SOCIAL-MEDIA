// HowItWorksModal — Part 5 requirement.
// Plain-language breakdown of exactly what's automated vs manual, and why.

interface HowItWorksModalProps {
  onClose: () => void;
}

export default function HowItWorksModal({ onClose }: HowItWorksModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 overflow-y-auto py-8 px-4">
      <div className="bg-white w-full max-w-lg border border-black">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-gray-500 font-medium">AutoReel Studio</p>
            <h2 className="text-lg font-bold text-black mt-0.5">How this works</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-black transition-colors p-1"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-6 py-5 space-y-6 text-sm">
          {/* What runs automatically */}
          <section>
            <h3 className="text-xs uppercase tracking-widest font-semibold text-black mb-3">
              ✓ What's fully automated (free, runs here)
            </h3>
            <ul className="space-y-2 text-gray-700">
              <li className="flex gap-2">
                <span className="text-black mt-0.5">—</span>
                <span><strong>Video idea generation</strong> — topic, hook, script outline, and target length, powered by Gemini via your own free API key from Google AI Studio.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-black mt-0.5">—</span>
                <span><strong>Veo prompt generation</strong> — a ready-to-paste text prompt optimised for short-form video generation.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-black mt-0.5">—</span>
                <span><strong>Caption writing</strong> — platform-native captions for Instagram, TikTok, YouTube Shorts, and Facebook, including hashtags.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-black mt-0.5">—</span>
                <span><strong>Review, feedback loop, and regeneration</strong> — request changes with notes and get updated content in seconds.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-black mt-0.5">—</span>
                <span><strong>Schedule checklist</strong> — a personal posting calendar stored in your browser (localStorage), with mark-as-posted tracking.</span>
              </li>
            </ul>
          </section>

          {/* What's manual */}
          <section>
            <h3 className="text-xs uppercase tracking-widest font-semibold text-black mb-3">
              ✗ What you do manually (and why)
            </h3>
            <ul className="space-y-3 text-gray-700">
              <li className="flex gap-2">
                <span className="text-black mt-0.5">—</span>
                <div>
                  <strong>Creating the video with Veo</strong> — Google does not offer a free, automatable Veo API. You paste the generated prompt into{' '}
                  <a
                    href="https://vids.new"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-black"
                  >
                    Google Vids
                  </a>{' '}
                  or{' '}
                  <a
                    href="https://labs.google/flow"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-black"
                  >
                    Google Flow
                  </a>{' '}
                  using your own Google account (free). Then you download and upload the clip back here.
                </div>
              </li>
              <li className="flex gap-2">
                <span className="text-black mt-0.5">—</span>
                <div>
                  <strong>Posting to Instagram, TikTok, and Facebook</strong> — publishing via API requires separate developer accounts and formal app review. Meta's review process alone typically takes 4–8 weeks and isn't guaranteed. There is no way to bypass this for free. This app gives you captions to copy and a video to download so manual posting is one-click-easy.
                </div>
              </li>
              <li className="flex gap-2">
                <span className="text-black mt-0.5">—</span>
                <div>
                  <strong>Publishing to YouTube</strong> — YouTube's API is the most approachable of the four, but still requires you to set up a Google Cloud project and an OAuth consent screen. The Publish screen shows a scaffolded button labelled clearly with what you'd still need to configure yourself.
                </div>
              </li>
              <li className="flex gap-2">
                <span className="text-black mt-0.5">—</span>
                <div>
                  <strong>Sending the review to a client</strong> — there's no free email-sending API built in. The "Send to client" option generates a copyable HTML summary you email yourself. Nothing leaves your browser automatically.
                </div>
              </li>
            </ul>
          </section>

          {/* Data / Privacy */}
          <section>
            <h3 className="text-xs uppercase tracking-widest font-semibold text-black mb-3">
              Your video file
            </h3>
            <p className="text-gray-700">
              The video you upload never leaves your browser. It is held in memory as a blob URL and is used only for the in-page preview and the local download button. The server never receives it.
            </p>
          </section>

          {/* API key */}
          <section>
            <h3 className="text-xs uppercase tracking-widest font-semibold text-black mb-3">
              API key requirement
            </h3>
            <p className="text-gray-700">
              All Gemini calls require a <strong>GEMINI_API_KEY</strong> in your{' '}
              <code className="bg-gray-100 px-1 py-0.5 text-xs">.env.local</code> file. Get one free at{' '}
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-black"
              >
                aistudio.google.com
              </a>
              . The free tier has rate limits; sustained high usage may require a paid plan.
            </p>
          </section>
        </div>

        <div className="border-t border-gray-200 px-6 py-4">
          <button
            onClick={onClose}
            className="w-full bg-black text-white text-sm font-medium py-2.5 hover:bg-gray-900 transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
