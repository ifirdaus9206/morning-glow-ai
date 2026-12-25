import type { Metadata } from 'next';
import Link from 'next/link';
import { DeleteLocalDataButton } from '@/components/DeleteLocalDataButton';

export const metadata: Metadata = {
  title: 'Padam Akaun & Data / Delete Account — Morning Glow AI (Bersama FZ)',
  description:
    'Arahan rasmi pemadaman akaun dan data pengguna Morning Glow AI untuk pematuhan Google Play Store.',
};

import { Suspense } from 'react';

function SkeletonLoader({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4 animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-20 bg-[#EFE3D1] dark:bg-[#3A3027] rounded-2xl" />
      ))}
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="p-4 rounded-xl bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-sm">
      {message}
    </div>
  );
}

export default function DeleteAccountPage() {
  const loading = false;
  const error = null;

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FDF7EE] dark:bg-[#171311] text-[#3B2E26] dark:text-[#F6EEE4] px-4 py-10">
        <div className="max-w-3xl mx-auto space-y-6 bg-white dark:bg-[#211B16] border border-[#EBDCCB] dark:border-[#3A3027] rounded-3xl p-6 sm:p-10 shadow-sm">
          <SkeletonLoader count={3} />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#FDF7EE] dark:bg-[#171311] text-[#3B2E26] dark:text-[#F6EEE4] px-4 py-10">
        <div className="max-w-3xl mx-auto space-y-6 bg-white dark:bg-[#211B16] border border-[#EBDCCB] dark:border-[#3A3027] rounded-3xl p-6 sm:p-10 shadow-sm">
          <ErrorMessage message="Gagal memuatkan data. Sila cuba lagi." />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FDF7EE] dark:bg-[#171311] text-[#3B2E26] dark:text-[#F6EEE4] px-4 py-10">
      <div className="max-w-3xl mx-auto space-y-6 bg-white dark:bg-[#211B16] border border-[#EBDCCB] dark:border-[#3A3027] rounded-3xl p-6 sm:p-10 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE3D1] dark:border-[#3A3027] pb-4">
          <div>
            <h1 className="text-2xl font-bold">Padam Akaun &amp; Data · Delete Account</h1>
            <p className="text-xs text-[#7A6A5E] dark:text-[#B8A89A] mt-1">
              Morning Glow AI (online.fzhab.morningglowai) · Bersama FZ
            </p>
          </div>
          <Link
            href="/"
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#EE855E] text-white hover:bg-[#DF724A]"
          >
            ← Kembali ke Aplikasi
          </Link>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-[#5A4B40] dark:text-[#D4C5B9]">
          <p>
            Selaras dengan dasar keselamatan data <strong>Google Play Store</strong>, anda mempunyai hak penuh untuk memadam akaun serta semua data berkaitan Morning Glow AI pada bila-bila masa.
          </p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              <strong>Padam Serta-Merta Dalam Aplikasi</strong>: Buka aplikasi → pergi ke tab <strong>Tetapan → Akaun</strong> → tekan <strong>Log Keluar</strong> &amp; <strong>Set Semula Ruang Kerja (Reset Workspace)</strong> untuk membersihkan semua data tempatan.
            </li>
            <li>
              <strong>Permohonan Padam Data Awan Firebase Penuh</strong>: Hantar e-mel kepada{' '}
              <a href="mailto:ifirdaus9206@gmail.com?subject=Permohonan%20Padam%20Akaun%20Morning%20Glow%20AI" className="text-[#EE855E] font-semibold underline">
                ifirdaus9206@gmail.com
              </a>{' '}
              menggunakan alamat e-mel Google yang berdaftar dengan tajuk <em>&ldquo;Permohonan Padam Akaun Morning Glow AI&rdquo;</em>.
            </li>
            <li>
              <strong>Tempoh Pemprosesan</strong>: Semua rekod profil, jadual Firestore, dan pengesahan Firebase Authentication akan dipadam secara kekal dalam tempoh <strong>7 hari bekerja</strong> (rekod resit transaksi FPX yang diwajibkan undang-undang mungkin disimpan secara terhad untuk tujuan perakaunan).
            </li>
          </ol>
          <DeleteLocalDataButton />
        </section>

        <div className="pt-4 border-t border-[#EFE3D1] dark:border-[#3A3027] flex flex-wrap gap-4 text-xs">
          <Link href="/" className="underline text-[#EE855E]">Halaman Utama</Link>
          <Link href="/privacy" className="underline text-[#EE855E]">Dasar Privasi</Link>
          <a href="https://fzhab.online" className="underline text-[#EE855E]">Portal Bersama FZ (fzhab.online)</a>
        </div>
      </div>
    </main>
  );
}
