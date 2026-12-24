'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[MorningGlow:AppError]', error);
  }, [error]);

  return (
    <main className="min-h-screen bg-[#FDF7EE] dark:bg-[#171311] text-[#3B2E26] dark:text-[#F6EEE4] flex items-center justify-center p-5">
      <div className="w-full max-w-lg rounded-3xl border border-[#E8DAC6] dark:border-[#3A3027] bg-[#FFF9F1] dark:bg-[#231D19] p-7 sm:p-9 shadow-[0_12px_36px_rgba(92,70,50,0.08)] space-y-5">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#FCE7DF] dark:bg-[#3A241E] border border-[#F3C8B8] dark:border-[#59362C] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6 text-[#C25D3A] dark:text-[#F09A7A]" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#7A6A5E] dark:text-[#B8A89A]">
              MorningGlow · Pemulihan Aplikasi
            </p>
            <h1 className="font-display text-2xl font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
              Paparan terganggu sebentar
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-[#5E4E43] dark:text-[#D4C5B9] leading-relaxed">
          Usah risau — jadual, profil dan simpanan tempatan anda tidak hilang. Klik{' '}
          <strong>Cuba Semula</strong> untuk memulihkan paparan pagi anda dengan segera.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#EE855E] hover:bg-[#DF724A] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Cuba Semula</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.location.reload();
              }
            }}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FAF2E6] dark:bg-[#2E251D] hover:bg-[#F3E6D3] dark:hover:bg-[#3A2F26] text-[#3B2E26] dark:text-[#F6EEE4] border border-[#E6D8C6] dark:border-[#443830] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Muat Semula Aplikasi</span>
          </button>
        </div>
      </div>
    </main>
  );
}
