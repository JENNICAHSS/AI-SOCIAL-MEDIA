import { useState } from 'react';
import type { ContentVersion } from '../../types';

interface VersionHistoryProps {
  versions: ContentVersion[];
  currentIndex: number;
  onRestore: (index: number) => void;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export default function VersionHistory({ versions, currentIndex, onRestore }: VersionHistoryProps) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [compareIdx, setCompareIdx] = useState<number | null>(null);

  if (versions.length === 0) {
    return (
      <div className="border border-dashed border-gray-200 py-8 text-center text-xs text-gray-400">
        No versions yet. Versions are saved automatically each time content is generated.
      </div>
    );
  }

  const current = versions[currentIndex];
  const compareVersion = compareIdx !== null ? versions[compareIdx] : null;

  return (
    <div className="space-y-4">
      <p className="text-xs text-gray-500">
        {versions.length} version{versions.length !== 1 ? 's' : ''} saved. Versions are stored in browser localStorage.
      </p>

      {/* Version list */}
      <div className="divide-y divide-gray-100 border border-gray-200">
        {[...versions].reverse().map((version, reversedIdx) => {
          const realIdx = versions.length - 1 - reversedIdx;
          const isCurrent = realIdx === currentIndex;
          const isExpanded = expandedIdx === realIdx;
          const isCompare = compareIdx === realIdx;

          return (
            <div key={version.version} className={isCurrent ? 'bg-gray-50' : 'bg-white'}>
              {/* Header row */}
              <div className="flex items-center justify-between px-4 py-3 gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="text-xs font-mono font-bold text-black flex-shrink-0">v{version.version}</span>
                  {isCurrent && (
                    <span className="text-xs border border-black bg-black text-white px-1.5 py-0 font-medium flex-shrink-0">
                      CURRENT
                    </span>
                  )}
                  <span className="text-xs text-gray-400 flex-shrink-0">{formatDate(version.createdAt)}</span>
                  {version.styleUsed && (
                    <span className="text-xs text-gray-500 truncate">· {version.styleUsed}</span>
                  )}
                </div>
                <div className="flex gap-1.5 flex-shrink-0">
                  <button
                    onClick={() => setExpandedIdx(isExpanded ? null : realIdx)}
                    className="text-xs px-2.5 py-1 border border-gray-200 hover:border-black text-gray-500 hover:text-black transition-colors"
                  >
                    {isExpanded ? 'Hide' : 'View'}
                  </button>
                  {!isCurrent && (
                    <>
                      <button
                        onClick={() => setCompareIdx(isCompare ? null : realIdx)}
                        className={`text-xs px-2.5 py-1 border transition-colors ${
                          isCompare ? 'border-black bg-black text-white' : 'border-gray-200 text-gray-500 hover:border-black hover:text-black'
                        }`}
                      >
                        {isCompare ? 'Uncompare' : 'Compare'}
                      </button>
                      <button
                        onClick={() => onRestore(realIdx)}
                        className="text-xs px-2.5 py-1 bg-black text-white font-medium hover:bg-gray-800 transition-colors"
                      >
                        Restore
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Feedback note */}
              {version.feedbackNote && (
                <div className="px-4 pb-2">
                  <p className="text-xs text-gray-500 border-l-2 border-gray-300 pl-2 italic">
                    Change note: {version.feedbackNote}
                  </p>
                </div>
              )}

              {/* Expanded detail */}
              {isExpanded && (
                <div className="border-t border-gray-100 px-4 py-3 space-y-3 text-xs bg-gray-50">
                  {[
                    ['Topic', version.topic],
                    ['Hook', version.hook],
                    ['Script outline', version.script_outline],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="uppercase tracking-widest font-semibold text-gray-400 mb-0.5">{label}</p>
                      <p className="text-gray-700 leading-relaxed">{value}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Side-by-side compare */}
      {compareVersion && current && (
        <div className="border border-gray-200">
          <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-100">
            <p className="text-xs uppercase tracking-widest font-semibold text-black">
              Comparing v{current.version} (current) vs v{compareVersion.version}
            </p>
          </div>
          <div className="grid grid-cols-2 divide-x divide-gray-100 text-xs">
            {(['topic', 'hook', 'script_outline'] as const).map((field) => (
              <div key={field} className="col-span-2 grid grid-cols-2 divide-x divide-gray-100 border-t border-gray-100 first:border-t-0">
                <div className="px-3 py-2">
                  <p className="text-gray-400 uppercase font-semibold tracking-widest mb-0.5">{field.replace('_', ' ')}</p>
                  <p className="text-black leading-relaxed">{current[field]}</p>
                </div>
                <div className="px-3 py-2">
                  <p className="text-gray-400 uppercase font-semibold tracking-widest mb-0.5">{field.replace('_', ' ')}</p>
                  <p className="text-gray-600 leading-relaxed">{compareVersion[field]}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
