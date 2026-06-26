// LimitationBanner — renders an honest constraint notice.
// Used throughout the app to surface exactly what can't be automated for free.
// Design: left-border editorial note, no color, only contrast.

interface LimitationBannerProps {
  title?: string;
  children: React.ReactNode;
  variant?: 'info' | 'warning';
}

export default function LimitationBanner({
  title,
  children,
  variant = 'info',
}: LimitationBannerProps) {
  return (
    <div
      className={`border-l-2 px-4 py-3 text-sm ${
        variant === 'warning'
          ? 'border-black bg-gray-100'
          : 'border-gray-400 bg-gray-50'
      }`}
    >
      {title && (
        <p className="text-xs uppercase tracking-widest font-semibold mb-1 text-black">
          {variant === 'warning' ? '⚠ ' : 'ℹ '}
          {title}
        </p>
      )}
      <div className="text-gray-700 leading-relaxed">{children}</div>
    </div>
  );
}
