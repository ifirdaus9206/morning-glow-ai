import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terma Penggunaan / Terms of Service — MorningGlow AI (Bersama FZ)',
  description: 'Terma penggunaan rasmi aplikasi MorningGlow AI oleh Bersama FZ.',
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#FDF7EE] dark:bg-[#171311] text-[#3B2E26] dark:text-[#F6EEE4] px-4 py-10">
      <div className="max-w-3xl mx-auto space-y-5 bg-white dark:bg-[#211B16] border border-[#EBDCCB] dark:border-[#3A3027] rounded-3xl p-6 sm:p-10 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE3D1] dark:border-[#3A3027] pb-4">
          <h1 className="text-2xl font-bold">Terma Penggunaan · Terms of Service</h1>
          <Link href="/" className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#EE855E] text-white hover:bg-[#DF724A]">
            ← Kembali ke Aplikasi
          </Link>
        </div>
        <div className="space-y-3 text-sm leading-relaxed text-[#5A4B40] dark:text-[#D4C5B9]">
          <p><strong>1. Penggunaan Aplikasi:</strong> MorningGlow AI disediakan oleh Bersama FZ (fzhab.online) sebagai pembantu produktiviti pagi, rutin harian &amp; keluarga berasaskan AI. Pelan asas adalah percuma, manakala pelan Pro &amp; Keluarga boleh dilanggan terus di dalam aplikasi melalui ToyyibPay FPX.</p>
          <p><strong>2. Penggunaan Adil (Fair Use):</strong> Penggunaan automatik/bot atau cubaan penyalahgunaan API AI adalah dilarang dan tertakluk kepada had kadar permintaan (rate limiting).</p>
          <p><strong>3. Privasi &amp; Sokongan:</strong> Rujuk <Link href="/privacy" className="underline text-[#EE855E]">Dasar Privasi</Link> atau <Link href="/delete-account" className="underline text-[#EE855E]">Padam Akaun</Link>. Pertanyaan: <strong>ifirdaus9206@gmail.com</strong>.</p>
        </div>
      </div>
    </main>
  );
}
