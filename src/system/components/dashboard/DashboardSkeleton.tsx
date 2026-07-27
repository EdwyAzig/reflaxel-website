import React from 'react';

export function DashboardSkeleton() {
  return (
    <div className="page-container space-y-6 md:space-y-8 page-enter animate-pulse">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-8 md:h-10 w-48 bg-slate-200 rounded-lg" />
          <div className="h-4 w-64 bg-slate-100 rounded" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-32 bg-slate-200 rounded-xl" />
          <div className="h-10 w-28 bg-slate-100 rounded-xl" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6 h-36" />
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 h-40" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 h-72" />
        <div className="bg-white rounded-2xl border border-slate-200 h-72" />
      </div>
    </div>
  );
}

export function PanelSkeleton({ className = 'h-48' }: { className?: string }) {
  return <div className={`bg-white rounded-2xl border border-slate-200 animate-pulse ${className}`} />;
}
