import type { YouTubeUploadState } from '../../types';

interface AnalyticsDashboardProps {
  uploadState: YouTubeUploadState;
  onBack: () => void;
}

function MetricCard({ label, value, coming }: { label: string; value?: string; coming: boolean }) {
  return (
    <div className={`border p-4 ${coming ? 'border-gray-100 bg-gray-50' : 'border-gray-200'}`}>
      <p className="text-xs text-gray-400 uppercase tracking-widest">{label}</p>
      {coming ? (
        <div className="mt-2">
          <div className="h-6 w-16 bg-gray-200 rounded" />
          <p className="text-xs text-gray-300 mt-1.5">Coming Soon</p>
        </div>
      ) : (
        <p className="text-2xl font-mono font-bold text-black mt-1">{value ?? '—'}</p>
      )}
    </div>
  );
}

export default function AnalyticsDashboard({ uploadState, onBack }: AnalyticsDashboardProps) {
  const isPublished = uploadState.status === 'published';

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Analytics</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">YouTube Performance</h2>
      </div>

      {/* Status */}
      {isPublished && uploadState.videoUrl ? (
        <div className="border border-black px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-black">Video is live</p>
            <p className="text-xs text-gray-500 mt-0.5">Published {uploadState.uploadedAt ? new Date(uploadState.uploadedAt).toLocaleString() : ''}</p>
          </div>
          <a href={uploadState.videoUrl} target="_blank" rel="noopener noreferrer"
            className="text-xs border border-black px-3 py-1.5 font-medium hover:bg-black hover:text-white transition-colors">
            Open YouTube →
          </a>
        </div>
      ) : (
        <div className="border border-dashed border-gray-200 px-4 py-3 text-center">
          <p className="text-xs text-gray-400">Analytics will be available after your video is published.</p>
        </div>
      )}

      {/* Honest note */}
      <div className="border-l-2 border-gray-300 bg-gray-50 px-4 py-3 text-xs text-gray-600">
        <strong className="text-black">Future Integration.</strong> Live analytics require connecting the YouTube Analytics API.
        The dashboard below shows the planned layout. Connect Analytics API (free, part of Google Cloud) to populate real data.
      </div>

      {/* Metric grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <MetricCard label="Views"            coming={true} />
        <MetricCard label="Watch Time (hrs)" coming={true} />
        <MetricCard label="Likes"            coming={true} />
        <MetricCard label="Comments"         coming={true} />
        <MetricCard label="CTR"              coming={true} />
        <MetricCard label="Subscribers +/-"  coming={true} />
      </div>

      {/* Audience retention placeholder */}
      <div className="border border-gray-100 bg-gray-50 p-4">
        <p className="text-xs uppercase tracking-widest font-medium text-gray-400 mb-3">Audience Retention</p>
        <div className="h-20 flex items-end gap-0.5">
          {Array.from({ length: 30 }, (_, i) => (
            <div key={i} className="flex-1 bg-gray-200 rounded-t"
              style={{ height: `${40 + Math.sin(i * 0.5) * 25 + Math.random() * 10}%` }} />
          ))}
        </div>
        <p className="text-xs text-gray-300 mt-2 text-center">Requires YouTube Analytics API — Coming Soon</p>
      </div>

      {/* Top performing placeholder */}
      <div className="border border-gray-100">
        <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-100">
          <p className="text-xs uppercase tracking-widest font-medium text-gray-400">Top Performing Moments</p>
        </div>
        <div className="px-4 py-6 text-center text-xs text-gray-300">
          Coming Soon — requires YouTube Analytics API
        </div>
      </div>

      {/* Integration guide */}
      <div className="border border-gray-200 p-4 space-y-2">
        <p className="text-xs font-semibold text-black uppercase tracking-widest">Enable Analytics</p>
        <div className="text-xs text-gray-600 space-y-1">
          <p>1. Enable <strong>YouTube Analytics API</strong> in Google Cloud Console</p>
          <p>2. Same OAuth credentials as YouTube upload</p>
          <p>3. Scope: <code className="bg-gray-100 px-1">youtube.readonly</code></p>
          <p>4. Analytics data available 24-48h after publish</p>
        </div>
        <a href="https://developers.google.com/youtube/analytics" target="_blank" rel="noopener noreferrer"
          className="text-xs underline text-gray-500 hover:text-black">
          YouTube Analytics API docs →
        </a>
      </div>

      <button onClick={onBack}
        className="w-full border border-gray-300 text-gray-600 text-sm font-medium py-2.5 hover:border-black hover:text-black transition-colors">
        ← Back to dashboard
      </button>
    </div>
  );
}
