'use client';
import { IconAlertTriangle } from '@tabler/icons-react';

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center">
        <IconAlertTriangle size={28} className="text-red-400" />
      </div>
      <div className="text-center">
        <h2 className="font-display font-semibold text-neutral-100 mb-1">Something went wrong</h2>
        <p className="text-sm text-neutral-500">{error.message || 'An unexpected error occurred'}</p>
      </div>
      <button onClick={reset} className="btn-secondary">Try again</button>
    </div>
  );
}
