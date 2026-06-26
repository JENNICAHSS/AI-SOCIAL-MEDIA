import LimitationBanner from '../LimitationBanner';

interface CommentAssistantProps {
  videoId?: string;
  onBack: () => void;
}

function FeatureRow({
  label, description, status,
}: {
  label: string;
  description: string;
  status: 'ready' | 'api_required' | 'planned';
}) {
  const badges: Record<string, string> = {
    ready:        'border-black text-black',
    api_required: 'border-gray-300 text-gray-400',
    planned:      'border-gray-200 text-gray-300',
  };
  const labels: Record<string, string> = {
    ready:        'Ready',
    api_required: 'Requires API',
    planned:      'Planned',
  };
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-50 last:border-0">
      <div className="flex-1">
        <p className={`text-sm font-medium ${status === 'planned' ? 'text-gray-300' : 'text-black'}`}>{label}</p>
        <p className="text-xs text-gray-400 mt-0.5">{description}</p>
      </div>
      <span className={`text-xs px-2 py-0.5 border font-medium flex-shrink-0 ${badges[status]}`}>
        {labels[status]}
      </span>
    </div>
  );
}

export default function CommentAssistant({ videoId, onBack }: CommentAssistantProps) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Comment Assistant</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Comment Management</h2>
        <p className="text-sm text-gray-500 mt-1">
          AI-powered comment reading, drafting, and moderation for your YouTube Shorts.
        </p>
      </div>

      <LimitationBanner title="Requires additional YouTube API permissions">
        Comment management requires <strong>youtube.force-ssl</strong> scope and enabling the YouTube Data API
        Comments resource in your Google Cloud project. The same OAuth credentials are used.
        Set up YouTube upload first, then add this scope to your consent screen.
      </LimitationBanner>

      {/* Feature list */}
      <div className="border border-gray-200">
        <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-100">
          <p className="text-xs uppercase tracking-widest font-medium text-gray-400">Capabilities</p>
        </div>
        <div className="px-4">
          <FeatureRow
            label="Read latest comments"
            description="Pull comments from your uploaded video via YouTube API"
            status="api_required"
          />
          <FeatureRow
            label="AI reply drafts"
            description="Gemini drafts replies in your brand voice — you approve before posting"
            status="api_required"
          />
          <FeatureRow
            label="Sentiment analysis"
            description="Classify comments as positive, neutral, or negative"
            status="api_required"
          />
          <FeatureRow
            label="Spam detection"
            description="Flag likely spam or bot comments for review"
            status="api_required"
          />
          <FeatureRow
            label="Auto-reply rules"
            description="Set keyword-based rules for automated responses"
            status="planned"
          />
          <FeatureRow
            label="Bulk moderation"
            description="Approve, hide, or report multiple comments at once"
            status="planned"
          />
        </div>
      </div>

      {/* Setup guide */}
      <div className="border border-gray-200 p-4 space-y-3">
        <p className="text-xs font-semibold text-black uppercase tracking-widest">How to enable</p>
        <div className="text-xs text-gray-600 space-y-1.5">
          <div>1. Complete YouTube upload setup (OAuth credentials)</div>
          <div>2. Add scope to OAuth consent screen:</div>
          <code className="block bg-gray-100 px-3 py-1.5 text-xs">https://www.googleapis.com/auth/youtube.force-ssl</code>
          <div>3. Enable <strong>Comments: list, insert</strong> in YouTube Data API v3</div>
          <div>4. Re-authorize: click "Connect YouTube" on the Upload screen</div>
        </div>
        <a href="https://developers.google.com/youtube/v3/docs/comments"
          target="_blank" rel="noopener noreferrer"
          className="text-xs underline text-gray-500 hover:text-black">
          YouTube Comments API docs →
        </a>
      </div>

      {videoId && (
        <div className="border border-dashed border-gray-200 p-4 text-center">
          <p className="text-xs text-gray-400">Video ID: <code className="font-mono">{videoId}</code></p>
          <p className="text-xs text-gray-300 mt-1">Once API is connected, comments for this video will appear here</p>
        </div>
      )}

      <button onClick={onBack}
        className="w-full border border-gray-300 text-gray-600 text-sm font-medium py-2.5 hover:border-black hover:text-black transition-colors">
        ← Back
      </button>
    </div>
  );
}
