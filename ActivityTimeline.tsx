import type { ActivityEvent, ActivityEventType } from '../../types';

interface ActivityTimelineProps {
  events: ActivityEvent[];
  maxVisible?: number;
}

const EVENT_ICONS: Partial<Record<ActivityEventType, string>> = {
  project_created:          '◎',
  idea_generated:           '💡',
  prompt_generated:         '✍',
  prompt_optimized:         '↑',
  variants_generated:       '⊞',
  prompt_style_applied:     '◈',
  prompt_scored:            '◉',
  negative_prompt_generated:'−',
  shots_generated:          '⊟',
  video_uploaded:           '↑',
  video_reviewed:           '◎',
  captions_generated:       '✎',
  seo_generated:            '◈',
  youtube_metadata_generated:'▶',
  feedback_imported:        '←',
  status_changed:           '→',
  version_restored:         '↩',
  thumbnail_captured:       '⊡',
  youtube_authorized:       '✓',
  youtube_upload_started:   '↑',
  youtube_upload_complete:  '✓',
  youtube_scheduled:        '◷',
  checklist_approved:       '✓',
  playwright_started:       '◎',
  playwright_success:       '✓',
  playwright_failed:        '✕',
};

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function ActivityTimeline({ events, maxVisible = 8 }: ActivityTimelineProps) {
  const sorted = [...events].sort((a, b) =>
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
  const visible = sorted.slice(0, maxVisible);
  const hidden = sorted.length - maxVisible;

  if (events.length === 0) {
    return (
      <p className="text-xs text-gray-300 text-center py-4">No activity yet.</p>
    );
  }

  return (
    <div className="space-y-0">
      {visible.map((event, i) => {
        const icon = EVENT_ICONS[event.type] ?? '·';
        const isFirst = i === 0;
        return (
          <div key={event.id} className={`flex gap-3 ${isFirst ? '' : 'opacity-70'}`}>
            {/* Timeline line */}
            <div className="flex flex-col items-center">
              <div className={`w-5 h-5 flex items-center justify-center flex-shrink-0 text-xs font-mono ${isFirst ? 'text-black' : 'text-gray-400'}`}>
                {icon}
              </div>
              {i < visible.length - 1 && (
                <div className="w-px flex-1 bg-gray-100 my-0.5" style={{ minHeight: 12 }} />
              )}
            </div>
            {/* Content */}
            <div className="pb-3 flex-1 min-w-0">
              <p className={`text-xs leading-relaxed ${isFirst ? 'text-black' : 'text-gray-600'}`}>
                {event.message}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{formatTime(event.timestamp)}</p>
            </div>
          </div>
        );
      })}
      {hidden > 0 && (
        <p className="text-xs text-gray-400 text-center pt-1">
          +{hidden} earlier event{hidden !== 1 ? 's' : ''}
        </p>
      )}
    </div>
  );
}
