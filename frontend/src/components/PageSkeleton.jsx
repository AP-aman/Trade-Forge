'use client';

function PulseBlock({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-[#1b1d21] ${className}`}
      aria-hidden="true"
    />
  );
}

export default function PageSkeleton({ variant = 'portfolio' }) {
  if (variant === 'strategies') {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading Algo Studio">
        <div className="space-y-2">
          <PulseBlock className="h-7 w-64" />
          <PulseBlock className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="tf-card space-y-4 p-4 lg:col-span-4">
            <PulseBlock className="h-6 w-40" />
            <PulseBlock className="h-10 w-full" />
            <div className="grid grid-cols-2 gap-2">
              <PulseBlock className="h-10 w-full" />
              <PulseBlock className="h-10 w-full" />
            </div>
            <PulseBlock className="h-10 w-full" />
            <PulseBlock className="h-10 w-full" />
          </div>
          <div className="tf-card space-y-4 p-4 lg:col-span-8">
            <PulseBlock className="h-6 w-36" />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <PulseBlock className="h-32 w-full" />
              <PulseBlock className="h-32 w-full" />
              <PulseBlock className="h-32 w-full" />
              <PulseBlock className="h-32 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading workspace">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <PulseBlock className="h-7 w-56" />
          <PulseBlock className="h-4 w-80 max-w-full" />
        </div>
        <PulseBlock className="h-9 w-24" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PulseBlock className="h-28 w-full" />
        <PulseBlock className="h-28 w-full" />
        <PulseBlock className="h-28 w-full" />
        <PulseBlock className="h-28 w-full" />
      </div>

      <div className="tf-card space-y-3 p-4">
        <PulseBlock className="h-5 w-44" />
        <PulseBlock className="h-10 w-full" />
        <PulseBlock className="h-10 w-full" />
        <PulseBlock className="h-10 w-full" />
      </div>
    </div>
  );
}
