import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Mod Luar Talian / Offline Mode — MorningGlow AI',
  description: 'Halaman sandaran luar talian PWA MorningGlow AI.',
};

export default function OfflinePage() {
  return (
    <main className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full text-center space-y-4 bg-white dark:bg-[#211B16] border border-[#EBDCCB] dark:border-[#3A3027] rounded-3xl p-8 shadow-sm">
        <div className="text-4xl">📡</div>
        <h1 className="text-xl font-bold">Tiada Sambungan Internet · You&apos;re Offline</h1>
        <p className="text-sm text-[#6B5A4E] dark:text-[#B8A89A] leading-relaxed">
          Data rutin tempatan anda kekal selamat pada peranti ini. Sambungkan semula Wi-Fi atau data mudah alih untuk menyegerakkan AI &amp; awan.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#EE855E] text-white hover:bg-[#DF724A]"
          >
            Cuba Semula / Retry
          </Link>
        </div>
      </div>
    </main>
  );
}
