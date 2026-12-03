'use client';

import React from 'react';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border border-[#04D361]/40 bg-[#0B1021]/95 px-4 py-3 text-xs font-medium text-[#F1F5F9] shadow-lg shadow-black/60 backdrop-blur-md motion-reduce:transition-none"
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#04D361]/15 text-[#04D361]">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </span>
      <span>{message}</span>
    </div>
  );
}
