import { useState } from 'react';
import type { ScheduledItem, Captions } from '../types';
import LimitationBanner from './LimitationBanner';

interface ScheduleViewProps {
  scheduled: ScheduledItem[];
  onMarkPosted: (id: string) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
  onStartOver: () => void;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      weekday: 'short', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

const PLATFORMS: { key: keyof Captions; label: string }[] = [
  { key: 'instagram',      label: 'Instagram' },
  { key: 'tiktok',         label: 'TikTok' },
  { key: 'youtube_shorts', label: 'YouTube Shorts' },
  { key: 'facebook',       label: 'Facebook' },
];

interface ScheduleCardProps {
  item: ScheduledItem;
  overdue: boolean;
  onMarkPosted: () => void;
  onDelete: () => void;
}

function ScheduleCard({ item, overdue, onMarkPosted, onDelete }: ScheduleCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={`border ${
        item.posted ? 'border-gray-100 opacity-60'
          : overdue  ? 'border-black'
          : 'border-gray-200'
      }`}
    >
      {/* Card header */}
      <div className="px-4 py-3 flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {overdue && !item.posted && (
              <span className="text-xs bg-black text-white px-1.5 py-0.5 font-medium">OVERDUE</span>
            )}
            {item.posted && <span className="text-xs text-gray-400 font-medium">✓ Posted</span>}
            <span className="text-xs text-gray-500">{formatDate(item.scheduledFor)}</span>
          </div>
          <p className="text-sm font-medium text-black mt-0.5 truncate">{item.topic}</p>
          {item.videoFilename && (
            <p className="text-xs text-gray-400 truncate">Video: {item.videoFilename}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            onClick={() => setExpanded((v) => !v)}
            className="text-xs text-gray-400 hover:text-black px-2 py-1 border border-transparent hover:border-gray-200 transition-colors"
          >
            {expanded ? 'Hide' : 'Captions'}
          </button>
          {!item.posted && (
            <button
              onClick={onMarkPosted}
              className="text-xs bg-black text-white px-3 py-1.5 font-medium hover:bg-gray-800 transition-colors"
            >
              Mark posted
            </button>
          )}
          <button
            onClick={onDelete}
            className="text-xs text-gray-400 hover:text-black px-2 py-1 border border-transparent hover:border-gray-200 transition-colors"
            aria-label="Remove from schedule"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Captions expansion */}
      {expanded && (
        <div className="border-t border-gray-100 px-4 py-3 space-y-2 bg-gray-50">
          {PLATFORMS.map(({ key, label }) => (
            <div key={key}>
              <p className="text-xs font-semibold text-black">{label}</p>
              <p className="text-xs text-gray-600 leading-relaxed mt-0.5 whitespace-pre-line">
                {item.captions[key]}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ScheduleView({
  scheduled,
  onMarkPosted,
  onDelete,
  onBack,
  onStartOver,
}: ScheduleViewProps) {
  const pending = scheduled.filter((i) => !i.posted);
  const done    = scheduled.filter((i) =>  i.posted);

  const isPast = (iso: string) => new Date(iso) < new Date();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-gray-400 font-medium">Schedule</p>
        <h2 className="text-xl font-bold tracking-tight mt-1">Posting checklist</h2>
      </div>

      <LimitationBanner title="Personal checklist — not auto-posting">
        This schedule is stored in your browser's localStorage. It's a reminder list, not automatic posting.
        Items here do not post themselves — you post manually, then mark them done here.
        Clearing browser data will erase the schedule.
      </LimitationBanner>

      {/* Empty state */}
      {scheduled.length === 0 && (
        <div className="border border-dashed border-gray-200 py-12 text-center">
          <p className="text-sm text-gray-400">No scheduled posts yet.</p>
          <p className="text-xs text-gray-400 mt-1">
            Approve a video, then pick a date on the Publish screen to add one.
          </p>
          <button onClick={onBack} className="mt-4 text-xs underline hover:text-black text-gray-500 transition-colors">
            ← Back
          </button>
        </div>
      )}

      {pending.length > 0 && (
        <section className="space-y-3">
          <p className="text-xs uppercase tracking-widest font-medium text-gray-400">
            Pending — {pending.length} item{pending.length !== 1 ? 's' : ''}
          </p>
          {pending.map((item) => (
            <ScheduleCard
              key={item.id}
              item={item}
              overdue={isPast(item.scheduledFor)}
              onMarkPosted={() => onMarkPosted(item.id)}
              onDelete={() => onDelete(item.id)}
            />
          ))}
        </section>
      )}

      {done.length > 0 && (
        <section className="space-y-3">
          <p className="text-xs uppercase tracking-widest font-medium text-gray-400">
            Posted — {done.length} item{done.length !== 1 ? 's' : ''}
          </p>
          {done.map((item) => (
            <ScheduleCard
              key={item.id}
              item={item}
              overdue={false}
              onMarkPosted={() => {}}
              onDelete={() => onDelete(item.id)}
            />
          ))}
        </section>
      )}

      <div className="flex gap-3 pt-2">
        <button
          onClick={onBack}
          className="flex-1 border border-gray-300 text-gray-600 text-sm font-medium py-2.5 hover:border-black hover:text-black transition-colors"
        >
          ← Back
        </button>
        <button
          onClick={onStartOver}
          className="flex-1 bg-black text-white text-sm font-medium py-2.5 hover:bg-gray-900 transition-colors"
        >
          Create another video
        </button>
      </div>
    </div>
  );
}
