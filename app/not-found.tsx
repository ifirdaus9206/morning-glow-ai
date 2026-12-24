import Link from 'next/link';
import { Home } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#FDF7EE] dark:bg-[#171311] text-[#3B2E26] dark:text-[#F6EEE4] flex items-center justify-center px-6 py-12">
      <div className="max-w-md w-full rounded-3xl bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] p-8 text-center space-y-5 shadow-[0_8px_28px_rgba(92,70,50,0.06)]">
        <p className="font-mono text-sm font-bold text-[#EE855E]">404</p>
        <h1 className="font-display text-2xl font-bold">
          Halaman Tidak Ditemui
        </h1>
        <p className="text-sm text-[#6B5A4E] dark:text-[#B8A89A] leading-relaxed">
          Pautan yang anda buka mungkin telah dipindahkan atau tidak wujud lagi.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#EE855E] hover:bg-[#DF724A] text-white text-sm font-semibold transition-colors"
        >
          <Home className="w-4 h-4" />
          <span>Kembali ke Utama</span>
        </Link>
      </div>
    </main>
  );
}
