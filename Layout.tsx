import { useState } from 'react';
import type { AppStep } from '../types';
import StepRail from './StepRail';
import HowItWorksModal from './HowItWorksModal';

interface LayoutProps {
  currentStep: AppStep;
  onStartOver: () => void;
  children: React.ReactNode;
  error: string | null;
  onDismissError: () => void;
}

export default function Layout({
  currentStep,
  onStartOver,
  children,
  error,
  onDismissError,
}: LayoutProps) {
  const [showModal, setShowModal] = useState(false);

  const showStepRail = currentStep !== 'niche_input';
  const showStartOver = currentStep !== 'niche_input';

  return (
    <div className="min-h-screen bg-white text-black flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 flex items-center justify-between py-3">
          <button
            onClick={showStartOver ? onStartOver : undefined}
            className="group flex items-baseline gap-2"
          >
            <span className="font-mono text-xs font-bold tracking-tight text-black">AR</span>
            <span className="text-sm font-semibold tracking-tight text-black">AutoReel Studio</span>
          </button>

          <div className="flex items-center gap-3">
            {showStartOver && (
              <button
                onClick={onStartOver}
                className="text-xs text-gray-400 hover:text-black transition-colors uppercase tracking-widest"
              >
                Start over
              </button>
            )}
            <button
              onClick={() => setShowModal(true)}
              className="text-xs text-gray-400 hover:text-black transition-colors uppercase tracking-widest"
            >
              How it works
            </button>
          </div>
        </div>

        {/* Step rail appears after step 1 */}
        {showStepRail && <StepRail currentStep={currentStep} />}
      </header>

      {/* Error banner */}
      {error && (
        <div className="border-b border-black bg-black text-white text-sm">
          <div className="max-w-2xl mx-auto px-4 sm:px-6 py-3 flex items-start justify-between gap-4">
            <p>
              <span className="font-semibold">Error:</span> {error}
            </p>
            <button
              onClick={onDismissError}
              className="flex-shrink-0 text-white/60 hover:text-white transition-colors"
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-100 mt-auto">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between text-xs text-gray-400">
          <span>AutoReel Studio — local tool, your data stays here</span>
          <button
            onClick={() => setShowModal(true)}
            className="hover:text-black transition-colors"
          >
            Limitations &amp; setup
          </button>
        </div>
      </footer>

      {/* How It Works Modal */}
      {showModal && <HowItWorksModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
