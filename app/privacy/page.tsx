import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Dasar Privasi / Privacy Policy — Morning Glow AI (Bersama FZ)',
  description:
    'Dasar Privasi rasmi aplikasi Morning Glow AI (Cahaya Pagi) oleh Bersama FZ di morningglowai.fzhab.online.',
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#FDF7EE] dark:bg-[#171311] text-[#3B2E26] dark:text-[#F6EEE4] px-4 py-10">
      <div className="max-w-3xl mx-auto space-y-6 bg-white dark:bg-[#211B16] border border-[#EBDCCB] dark:border-[#3A3027] rounded-3xl p-6 sm:p-10 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE3D1] dark:border-[#3A3027] pb-4">
          <div>
            <h1 className="text-2xl font-bold">Dasar Privasi · Privacy Policy</h1>
            <p className="text-xs text-[#7A6A5E] dark:text-[#B8A89A] mt-1">
              Morning Glow AI · Bersama FZ · 12 Testers 14 Days Completed &amp; Data Safety (Firebase, Google Ads, ToyyibPay) Verified · Kemas kini: Disember 2026
            </p>
          </div>
          <Link
            href="/"
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#EE855E] text-white hover:bg-[#DF724A]"
          >
            ← Kembali ke Aplikasi
          </Link>
        </div>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-bold">1. Data Yang Dikumpul / Data We Collect</h2>
          <p>
            Aplikasi <strong>Morning Glow AI</strong> mengumpul maklumat minimum yang diperlukan untuk menyediakan fungsi pembantu pagi, jadual harian, cuaca, trafik dan penyelarasan keluarga:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-[#5A4B40] dark:text-[#D4C5B9]">
            <li><strong>Maklumat Akaun (Firebase Authentication / Google Sign-In)</strong>: Nama paparan, alamat e-mel, dan foto profil Google apabila anda memilih untuk log masuk.</li>
            <li><strong>Data Jadual &amp; Rutin (Firebase Firestore / Storan Tempatan)</strong>: Tugasan pagi, tetapan tenaga, keutamaan rutin keluarga, dan sejarah penyelidikan yang anda simpan.</li>
            <li><strong>Lokasi, Mikrofon &amp; Kamera (Pilihan Dengan Keizinan)</strong>: Digunakan hanya apabila anda mengaktifkan ciri cuaca/trafik setempat, input suara, atau muat naik gambar.</li>
            <li><strong>Transaksi Pembayaran (ToyyibPay FPX)</strong>: Pembayaran naik taraf pelan Pro/Keluarga diproses secara selamat melalui gerbang FPX rasmi ToyyibPay. Kami tidak menyimpan kata laluan bank atau nombor kad anda.</li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-bold">2. Bagaimana Data Digunakan / How Data Is Used</h2>
          <p className="text-[#5A4B40] dark:text-[#D4C5B9]">
            Data anda digunakan semata-mata untuk memperibadikan jadual pagi, menyegerakkan kalendar Google (jika diizinkan), mengaktifkan pelan langganan yang sah, dan menambah baik prestasi aplikasi. Kami <strong>tidak menjual</strong> data peribadi anda kepada pihak ketiga.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-bold">3. Keselamatan &amp; Pemadaman Akaun / Security &amp; Account Deletion</h2>
          <p className="text-[#5A4B40] dark:text-[#D4C5B9]">
            Semua komunikasi dilindungi penyulitan HTTPS/TLS. Anda boleh memadam data dan akaun anda pada bila-bila masa melalui halaman{' '}
            <Link href="/delete-account" className="text-[#EE855E] font-semibold underline">
              Padam Akaun &amp; Data (/delete-account)
            </Link>{' '}
            atau hubungi sokongan rasmi Bersama FZ di <strong>ifirdaus9206@gmail.com</strong>.
          </p>
        </section>

        <div className="pt-4 border-t border-[#EFE3D1] dark:border-[#3A3027] flex flex-wrap gap-4 text-xs">
          <Link href="/" className="underline text-[#EE855E]">Halaman Utama</Link>
          <Link href="/delete-account" className="underline text-[#EE855E]">Padam Akaun &amp; Data</Link>
          <a href="https://fzhab.online" className="underline text-[#EE855E]">Portal Bersama FZ (fzhab.online)</a>
        </div>
      </div>
    </main>
  );
}
