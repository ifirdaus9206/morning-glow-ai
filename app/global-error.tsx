'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[MorningGlow:GlobalError]', error);
  }, [error]);

  return (
    <html lang="ms">
      <body className="font-sans antialiased bg-[#FDF7EE] text-[#3B2E26] min-h-screen flex items-center justify-center p-5">
        <main className="w-full max-w-lg rounded-3xl border border-[#E8DAC6] bg-[#FFF9F1] p-7 sm:p-9 shadow-[0_12px_36px_rgba(92,70,50,0.08)] space-y-5">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#FCE7DF] border border-[#F3C8B8] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6 text-[#C25D3A]" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#7A6A5E]">
                MorningGlow · Pemulihan Kecemasan
              </p>
              <h1 className="text-2xl font-bold text-[#3B2E26]">
                Aplikasi perlu dimuat semula
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#5E4E43] leading-relaxed">
            Berlaku gangguan luar jangka pada pelayar. Data tempatan anda kekal selamat. Sila klik{' '}
            <strong>Cuba Semula</strong> untuk kembali ke paparan utama.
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
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FAF2E6] hover:bg-[#F3E6D3] text-[#3B2E26] border border-[#E6D8C6] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Muat Semula Aplikasi</span>
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
