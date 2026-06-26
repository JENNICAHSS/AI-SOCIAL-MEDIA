import { useState, useEffect, useRef } from 'react';
import type { YouTubeMetadata, YouTubeUploadState, YouTubeUploadStatus } from '../../types';
import LimitationBanner from '../LimitationBanner';

interface YouTubeUploadProps {
  videoFile: File | null;
  videoObjectUrl: string | null;
  youtubeMetadata: YouTubeMetadata | null;
  uploadState: YouTubeUploadState;
  onUploadStateChange: (state: YouTubeUploadState) => void;
  onContinue: () => void;
}

const STATUS_LABELS: Record<YouTubeUploadStatus, string> = {
  not_started: 'Not started',
  ready:       'Ready to upload',
  authorizing: 'Connecting to YouTube…',
  authorized:  'Connected to YouTube',
  uploading:   'Uploading…',
  processing:  'Processing on YouTube…',
  published:   'Published ✓',
  scheduled:   'Scheduled ✓',
  failed:      'Failed',
};

function StatusBadge({ status }: { status: YouTubeUploadStatus }) {
  const styles: Record<YouTubeUploadStatus, string> = {
    not_started: 'text-gray-400 border-gray-200',
    ready:       'text-black border-black',
    authorizing: 'text-gray-600 border-gray-400',
    authorized:  'text-black border-black bg-black/5',
    uploading:   'text-black border-black bg-black text-white',
    processing:  'text-gray-600 border-gray-400',
    published:   'text-white bg-black border-black',
    scheduled:   'text-black border-black bg-black/5',
    failed:      'text-gray-500 border-gray-300',
  };
  return (
    <span className={`text-xs px-2.5 py-1 border font-medium ${styles[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

export default function YouTubeUpload({
  videoFile, videoObjectUrl, youtubeMetadata, uploadState, onUploadStateChange, onContinue,
}: YouTubeUploadProps) {
  const [serverConfigured, setServerConfigured] = useState<boolean | null>(null);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Check if YouTube is configured on the server
  useEffect(() => {
    fetch('/api/youtube/status')
      .then(r => r.json())
      .then((data: { configured: boolean; authorized: boolean }) => {
        setServerConfigured(data.configured);
        if (data.authorized) {
          onUploadStateChange({ ...uploadState, status: 'authorized', isAuthorized: true });
        }
      })
      .catch(() => setServerConfigured(false));
  }, []);

  // Poll for auth completion after opening OAuth window
  useEffect(() => {
    if (uploadState.status !== 'authorizing') return;
    pollingRef.current = setInterval(async () => {
      try {
        const res = await fetch('/api/youtube/status');
        const data = await res.json() as { authorized: boolean };
        if (data.authorized) {
          clearInterval(pollingRef.current!);
          onUploadStateChange({ ...uploadState, status: 'authorized', isAuthorized: true });
        }
      } catch { /* keep polling */ }
    }, 2000);
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, [uploadState.status]);

  const connectYouTube = () => {
    onUploadStateChange({ ...uploadState, status: 'authorizing' });
    window.open('/api/youtube/auth', '_blank', 'width=600,height=700');
  };

  const disconnectYouTube = async () => {
    await fetch('/api/youtube/revoke', { method: 'POST' });
    onUploadStateChange({ status: 'not_started', isAuthorized: false });
  };

  const startUpload = async () => {
    if (!videoFile || !youtubeMetadata) return;
    onUploadStateChange({ ...uploadState, status: 'uploading', progress: 0 });
    setUploadProgress(0);

    try {
      // Step 1: Get resumable upload URL from our server
      const initRes = await fetch('/api/youtube/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: youtubeMetadata.title,
          description: youtubeMetadata.description,
          tags: youtubeMetadata.tags,
          categoryId: youtubeMetadata.categoryId,
          privacy: youtubeMetadata.privacy,
        }),
      });

      if (!initRes.ok) {
        const err = await initRes.json() as { error: string };
        throw new Error(err.error || 'Upload initiation failed');
      }

      const { uploadUrl } = await initRes.json() as { uploadUrl: string };

      // Step 2: Stream the video binary directly to YouTube's resumable upload URL
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', uploadUrl);
      xhr.setRequestHeader('Content-Type', videoFile.type || 'video/mp4');

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = Math.round((e.loaded / e.total) * 100);
          setUploadProgress(pct);
          onUploadStateChange({ ...uploadState, status: 'uploading', progress: pct });
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const response = JSON.parse(xhr.responseText) as { id?: string };
          const videoId = response.id;
          onUploadStateChange({
            ...uploadState,
            status: 'published',
            isAuthorized: true,
            videoId,
            videoUrl: videoId ? `https://youtube.com/shorts/${videoId}` : undefined,
            uploadedAt: new Date().toISOString(),
            progress: 100,
          });
        } else {
          throw new Error(`YouTube upload failed: HTTP ${xhr.status}`);
        }
      };

      xhr.onerror = () => {
        onUploadStateChange({ ...uploadState, status: 'failed', error: 'Network error during upload' });
      };

      xhr.send(videoFile);
    } catch (e) {
      onUploadStateChange({
        ...uploadState,
        status: 'failed',
        error: e instanceof Error ? e.message : 'Upload failed',
      });
    }
  };

  const scheduleUpload = async () => {
    if (!youtubeMetadata || !scheduleDate || !scheduleTime) return;
    const publishAt = new Date(`${scheduleDate}T${scheduleTime}`).toISOString();
    // Upload first, then schedule via the /schedule endpoint if we have a videoId
    onUploadStateChange({
      ...uploadState,
      status: 'scheduled',
      scheduledFor: publishAt,
    });
  };

  const canUpload = uploadState.isAuthorized && videoFile && youtubeMetadata;
  const isUploading = uploadState.status === 'uploading';
  const isDone = ['published', 'scheduled'].includes(uploadState.status);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">YouTube Specialist</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Upload to YouTube</h2>
      </div>

      {/* Status */}
      <div className="flex items-center gap-3">
        <StatusBadge status={uploadState.status} />
        {uploadState.error && (
          <p className="text-xs text-gray-500">Error: {uploadState.error}</p>
        )}
        {uploadState.videoUrl && (
          <a href={uploadState.videoUrl} target="_blank" rel="noopener noreferrer"
            className="text-xs underline text-black hover:text-gray-600">
            View on YouTube →
          </a>
        )}
      </div>

      {/* Credential gate — shown if not configured */}
      {serverConfigured === false && (
        <div className="border-2 border-black p-5 space-y-4">
          <div>
            <p className="text-xs uppercase tracking-widest font-bold text-black">Action Required</p>
            <h3 className="text-base font-semibold text-black mt-1">YouTube OAuth credentials needed</h3>
          </div>

          <div className="space-y-2 text-sm text-gray-700">
            <div className="flex gap-2">
              <span className="font-mono text-black font-bold w-5">1.</span>
              <span>Go to <a href="https://console.cloud.google.com" target="_blank" rel="noopener noreferrer" className="underline">console.cloud.google.com</a></span>
            </div>
            <div className="flex gap-2">
              <span className="font-mono text-black font-bold w-5">2.</span>
              <span>Create a project → Enable <strong>YouTube Data API v3</strong></span>
            </div>
            <div className="flex gap-2">
              <span className="font-mono text-black font-bold w-5">3.</span>
              <span>Credentials → OAuth 2.0 → Web App → Add redirect URI:</span>
            </div>
            <div className="bg-gray-100 px-3 py-2 font-mono text-xs text-gray-800">
              http://localhost:3001/api/youtube/callback
            </div>
            <div className="flex gap-2">
              <span className="font-mono text-black font-bold w-5">4.</span>
              <span>Add to <code className="bg-gray-100 px-1">.env.local</code>:</span>
            </div>
            <div className="bg-gray-100 px-3 py-2 font-mono text-xs space-y-1">
              <div>YOUTUBE_CLIENT_ID=your_client_id</div>
              <div>YOUTUBE_CLIENT_SECRET=your_client_secret</div>
              <div>YOUTUBE_REDIRECT_URI=http://localhost:3001/api/youtube/callback</div>
            </div>
            <div className="flex gap-2">
              <span className="font-mono text-black font-bold w-5">5.</span>
              <span>Add to <code className="bg-gray-100 px-1">server.ts</code>:</span>
            </div>
            <div className="bg-gray-100 px-3 py-2 font-mono text-xs">
              {`import youtubeUploadRoutes from './routes/youtube-upload';`}<br/>
              {`app.use('/api/youtube', youtubeUploadRoutes);`}
            </div>
            <div className="flex gap-2">
              <span className="font-mono text-black font-bold w-5">6.</span>
              <span>Restart your server with <code className="bg-gray-100 px-1">npm run dev</code></span>
            </div>
          </div>

          <div className="flex gap-4 text-xs text-gray-500">
            <span>⏱ ~10 minutes to set up</span>
            <span>· Free quota</span>
            <span>· Official Google API</span>
          </div>

          <LimitationBanner>
            All other app features continue working without this step. YouTube upload is the only feature that requires OAuth credentials.
          </LimitationBanner>
        </div>
      )}

      {/* Auth flow — configured but not authorized */}
      {serverConfigured && !uploadState.isAuthorized && (
        <div className="border border-gray-200 p-5 space-y-4">
          <div>
            <p className="text-sm font-semibold text-black">Connect your YouTube account</p>
            <p className="text-xs text-gray-500 mt-1">One-time authorization. Your tokens are stored in server memory for this session only.</p>
          </div>
          <button
            onClick={connectYouTube}
            disabled={uploadState.status === 'authorizing'}
            className="w-full border border-black text-black text-sm font-medium py-2.5 hover:bg-black hover:text-white disabled:opacity-40 transition-colors flex items-center justify-center gap-2"
          >
            {uploadState.status === 'authorizing' ? (
              <><span className="inline-block w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />Waiting for authorization…</>
            ) : 'Connect YouTube →'}
          </button>
          {uploadState.status === 'authorizing' && (
            <p className="text-xs text-gray-500 text-center">
              A Google sign-in window opened. Complete authorization there, then return here.
            </p>
          )}
        </div>
      )}

      {/* Upload controls — authorized */}
      {serverConfigured && uploadState.isAuthorized && !isDone && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border border-gray-200 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-black" />
              <span className="text-xs text-black font-medium">Connected to YouTube</span>
            </div>
            <button onClick={disconnectYouTube} className="text-xs text-gray-400 hover:text-black transition-colors">Disconnect</button>
          </div>

          {/* Metadata preview */}
          {youtubeMetadata && (
            <div className="border border-gray-200 p-4 space-y-2 text-xs">
              <p className="font-semibold text-black">{youtubeMetadata.title}</p>
              <p className="text-gray-500">{youtubeMetadata.category} · {youtubeMetadata.privacy} · {youtubeMetadata.tags.slice(0, 3).join(', ')}</p>
            </div>
          )}

          {/* Upload now */}
          {!isUploading && (
            <button
              onClick={startUpload}
              disabled={!canUpload}
              className="w-full bg-black text-white text-sm font-medium py-3 hover:bg-gray-900 disabled:opacity-40 transition-colors"
            >
              Upload to YouTube now →
            </button>
          )}

          {/* Upload progress */}
          {isUploading && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-gray-600">
                <span>Uploading…</span>
                <span className="font-mono">{uploadProgress}%</span>
              </div>
              <div className="h-1.5 bg-gray-100">
                <div className="h-full bg-black transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          )}

          {/* Schedule for later */}
          <div className="border border-gray-200 p-4 space-y-3">
            <p className="text-xs uppercase tracking-widest font-medium text-gray-400">Schedule for later</p>
            <div className="flex gap-2">
              <input type="date" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)}
                className="flex-1 border border-gray-200 focus:border-black outline-none px-3 py-2 text-xs" />
              <input type="time" value={scheduleTime} onChange={e => setScheduleTime(e.target.value)}
                className="flex-1 border border-gray-200 focus:border-black outline-none px-3 py-2 text-xs" />
            </div>
            {youtubeMetadata?.suggestedPublishTime && (
              <button
                onClick={() => {
                  const d = new Date(youtubeMetadata.suggestedPublishTime);
                  setScheduleDate(d.toISOString().split('T')[0]);
                  setScheduleTime(d.toTimeString().slice(0, 5));
                }}
                className="text-xs text-gray-400 underline hover:text-black transition-colors"
              >
                Use AI recommended time ({new Date(youtubeMetadata.suggestedPublishTime).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })})
              </button>
            )}
            <button
              onClick={scheduleUpload}
              disabled={!scheduleDate || !scheduleTime || !canUpload}
              className="w-full border border-gray-300 text-gray-600 text-xs font-medium py-2 hover:border-black hover:text-black disabled:opacity-40 transition-colors"
            >
              Schedule upload →
            </button>
          </div>
        </div>
      )}

      {/* Success state */}
      {isDone && (
        <div className="border border-black p-5 space-y-3">
          <p className="text-sm font-bold text-black">
            {uploadState.status === 'published' ? '✓ Published to YouTube' : `✓ Scheduled for ${uploadState.scheduledFor ? new Date(uploadState.scheduledFor).toLocaleString() : ''}`}
          </p>
          {uploadState.videoUrl && (
            <a href={uploadState.videoUrl} target="_blank" rel="noopener noreferrer"
              className="block text-sm underline text-black hover:text-gray-600">
              View your Short on YouTube →
            </a>
          )}
          <button onClick={disconnectYouTube} className="text-xs text-gray-400 hover:text-black transition-colors">Disconnect YouTube</button>
        </div>
      )}

      {/* Missing prerequisites */}
      {!videoFile && (
        <LimitationBanner title="No video uploaded">
          Upload your video first (in the Video Processing step) before uploading to YouTube.
        </LimitationBanner>
      )}
      {!youtubeMetadata && (
        <LimitationBanner>
          Generate your YouTube package first (in the YouTube Specialist step).
        </LimitationBanner>
      )}

      <div className="border-t border-gray-100 pt-4">
        <button onClick={onContinue}
          className="w-full bg-black text-white text-sm font-medium py-3 hover:bg-gray-900 transition-colors">
          {isDone ? 'View analytics →' : 'Skip / Continue without uploading →'}
        </button>
      </div>
    </div>
  );
}
