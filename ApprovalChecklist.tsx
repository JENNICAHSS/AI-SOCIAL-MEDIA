import type { ReviewChecklistItem } from '../../types';

interface ApprovalChecklistProps {
  items: ReviewChecklistItem[];
  onToggle: (id: string) => void;
}

export default function ApprovalChecklist({ items, onToggle }: ApprovalChecklistProps) {
  const allChecked = items.every((i) => i.checked);
  const checkedCount = items.filter((i) => i.checked).length;

  return (
    <div className="border border-gray-200">
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-100">
        <p className="text-xs uppercase tracking-widest font-semibold text-black">Approval Checklist</p>
        <span className="text-xs text-gray-500 font-mono">{checkedCount}/{items.length}</span>
      </div>
      <div className="divide-y divide-gray-50">
        {items.map((item) => (
          <label
            key={item.id}
            className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-gray-50 transition-colors"
          >
            <input
              type="checkbox"
              checked={item.checked}
              onChange={() => onToggle(item.id)}
              className="w-3.5 h-3.5 accent-black flex-shrink-0"
            />
            <span className={`text-sm ${item.checked ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
              {item.label}
            </span>
          </label>
        ))}
      </div>
      {!allChecked && (
        <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50">
          <p className="text-xs text-gray-500">
            All {items.length} items must be checked before approval.{' '}
            <strong className="text-black">{items.length - checkedCount} remaining.</strong>
          </p>
        </div>
      )}
      {allChecked && (
        <div className="px-4 py-2.5 border-t border-gray-100 bg-black">
          <p className="text-xs text-white font-medium">✓ All items checked — ready to approve</p>
        </div>
      )}
    </div>
  );
}
