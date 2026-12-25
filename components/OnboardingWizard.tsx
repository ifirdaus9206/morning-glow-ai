'use client';

import React, { useState } from 'react';
import { ArrowRight, Bell, Check, Globe, Sparkles, Sun, X } from 'lucide-react';
import { GLOBAL_LANGUAGES } from '@/lib/i18n';
import type { AppLanguage, PlanTier } from '@/lib/types';

export interface OnboardingPayload {
  userName: string;
  language: AppLanguage;
  bedTime: string;
  firstCommitment: string;
  planTier: PlanTier;
  loadDemo: boolean;
}

interface OnboardingWizardProps {
  open: boolean;
  initialName: string;
  initialLanguage: AppLanguage;
  initialBedTime: string;
  initialFirstCommitment: string;
  initialPlanTier: PlanTier;
  browserNotifPermission: NotificationPermission | 'unsupported';
  onRequestBrowserNotifications: () => Promise<void>;
  onComplete: (payload: OnboardingPayload) => void;
  onDismiss: () => void;
}

export default function OnboardingWizard({
  open,
  initialName,
  initialLanguage,
  initialBedTime,
  initialFirstCommitment,
  initialPlanTier,
  browserNotifPermission,
  onRequestBrowserNotifications,
  onComplete,
  onDismiss,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [userName, setUserName] = useState(initialName);
  const [language, setLanguage] = useState<AppLanguage>(initialLanguage);
  const [bedTime, setBedTime] = useState(initialBedTime || '23:00');
  const [firstCommitment, setFirstCommitment] = useState(initialFirstCommitment || '08:00');
  const [planTier, setPlanTier] = useState<PlanTier>(initialPlanTier);
  const [loadDemo, setLoadDemo] = useState(false);

  if (!open) return null;

  const sanitizeNickname = (raw: string) =>
    raw
      .replace(/[<>`"'\\]/g, '')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .trim()
      .slice(0, 32);

  const isEn = language === 'en';

  const handleFinish = () => {
    const cleanName = sanitizeNickname(userName) || (isEn ? 'Friend' : 'Rakan');
    onComplete({
      userName: cleanName,
      language,
      bedTime,
      firstCommitment,
      planTier,
      loadDemo,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2C2119]/60 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-3xl bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] shadow-2xl p-6 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-[#FAD7C7] dark:bg-[#3A2820] flex items-center justify-center">
              <Sun className="w-5 h-5 text-[#EE855E]" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#EE855E]">
                {isEn ? `Step ${step} of 3` : `Langkah ${step} daripada 3`}
              </p>
              <h2 className="font-display text-xl font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                {isEn ? `${BRAND_NAME} Quick Start` : `Mula Pantas ${BRAND_NAME}`}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Langkau panduan mula"
            className="p-1.5 text-[#8C7B6E] hover:text-[#3B2E26] dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress bars */}
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                step >= idx ? 'bg-[#EE855E]' : 'bg-[#EFE3D1] dark:bg-[#3A3027]'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <p className="text-sm text-[#5A4B40] dark:text-[#C5B6A8]">
              {isEn
                ? 'Choose your nickname and language for your morning routine.'
                : 'Pilih nama panggilan dan bahasa untuk rutin pagi anda.'}
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                {isEn ? 'Your Nickname' : 'Nama Panggilan Anda'}
              </label>
              <input
                type="text"
                maxLength={32}
                value={userName}
                onChange={(e) => setUserName(e.target.value.slice(0, 32))}
                placeholder={isEn ? 'e.g. Firdaus / Aina (optional)' : 'cth: Firdaus / Aina (pilihan)'}
                className="w-full min-h-[48px] px-4 py-2.5 text-base rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4] outline-none focus:ring-2 focus:ring-[#EE855E] focus:border-[#EE855E]"
              />
              <p className="mt-1 text-[11px] text-[#7A6A5E] dark:text-[#A99A8D]">
                {isEn
                  ? 'Leave blank to continue as "Friend" (max 32 characters).'
                  : 'Biarkan kosong untuk teruskan sebagai "Rakan" (maks 32 aksara).'}
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                {isEn ? 'Preferred Language' : 'Bahasa Pilihan'}
              </label>
              <div className="relative flex items-center">
                <Globe className="w-4 h-4 text-[#6FA69A] absolute start-3 pointer-events-none" />
                <select
                  value={language}
                  onChange={(e) => {
                    const nextLang = e.target.value as AppLanguage;
                    setLanguage(nextLang);
                    try {
                      localStorage.setItem('morningglow_lang', nextLang);
                    } catch {
                      // ignore storage errors
                    }
                  }}
                  className="w-full min-h-[48px] ps-9 pe-4 py-2.5 text-base rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4] outline-none focus:ring-2 focus:ring-[#EE855E] focus:border-[#EE855E]"
                >
                  {GLOBAL_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} ({lang.englishName})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <p className="text-sm text-[#6B5A4E] dark:text-[#B8A89A]">
              Tetapkan waktu tidur &amp; komitmen pertama supaya MorningGlow mengira kitaran tidur 90
              minit terbaik serta notifikasi tepat masa.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Waktu Tidur
                </label>
                <input
                  type="time"
                  value={bedTime}
                  onChange={(e) => setBedTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 font-mono text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Komitmen Pertama
                </label>
                <input
                  type="time"
                  value={firstCommitment}
                  onChange={(e) => setFirstCommitment(e.target.value)}
                  className="w-full px-3.5 py-2.5 font-mono text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={
                browserNotifPermission === 'unsupported' || browserNotifPermission === 'granted'
              }
              onClick={() => void onRequestBrowserNotifications()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-[#DFEAD9] dark:bg-[#1E2E23] text-[#2E5233] dark:text-[#B4DFB9] cursor-pointer disabled:opacity-60"
            >
              <Bell className="w-4 h-4" />
              <span>
                {browserNotifPermission === 'granted'
                  ? 'Notifikasi Rasmi Sudah Aktif'
                  : browserNotifPermission === 'unsupported'
                    ? 'Notifikasi tidak disokong pelayar'
                    : 'Aktifkan Notifikasi Rasmi Peranti'}
              </span>
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <p className="text-sm text-[#6B5A4E] dark:text-[#B8A89A]">
              Anda akan bermula secara <strong>Percuma (Pelan Biasa)</strong>. Jika pilih <strong>Pro</strong> atau <strong>Keluarga</strong>, anda akan terus dibawa ke halaman pembayaran FPX ToyyibPay untuk pengaktifan rasmi.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'percuma', label: 'Biasa', sub: 'RM 0 · Percuma' },
                  { id: 'peribadi', label: '🔒 Pro', sub: 'Bayar FPX' },
                  { id: 'keluarga', label: '🔒 Keluarga', sub: 'Bayar FPX' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlanTier(p.id)}
                  className={`p-3 rounded-2xl border text-center cursor-pointer transition-colors ${
                    planTier === p.id
                      ? 'bg-[#FAD7C7]/70 dark:bg-[#3A2820] border-[#EE855E] text-[#3B2E26] dark:text-[#F5EDE4]'
                      : 'bg-white dark:bg-[#1A1511] border-[#EBDCCB] dark:border-[#3A3027] text-[#6B5A4E] dark:text-[#B8A89A]'
                  }`}
                >
                  <p className="text-sm font-bold">{p.label}</p>
                  <p className="text-xs opacity-80">{p.sub}</p>
                </button>
              ))}
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#FDF7EE] dark:bg-[#1D1712] border border-[#EFE3D1] dark:border-[#3A3027] cursor-pointer">
              <input
                type="checkbox"
                checked={loadDemo}
                onChange={(e) => setLoadDemo(e.target.checked)}
                className="mt-0.5 accent-[#6FA69A]"
              />
              <span className="text-xs sm:text-sm text-[#5A4B40] dark:text-[#D4C5B9]">
                Muatkan contoh jadual &amp; rutin harian supaya saya boleh terus cuba aplikasi.
              </span>
            </label>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-[#EFE3D1] dark:border-[#3A3027]">
          <button
            type="button"
            onClick={step === 1 ? onDismiss : () => setStep((s) => (s === 3 ? 2 : 1))}
            className="min-h-[44px] px-2 text-xs sm:text-sm font-semibold text-[#5C4B40] dark:text-[#D4C5B9] hover:text-[#2B211B] dark:hover:text-white hover:underline cursor-pointer"
          >
            {step === 1
              ? isEn
                ? 'Skip for now'
                : 'Langkau dahulu'
              : isEn
                ? 'Back'
                : 'Kembali'}
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 1 && !sanitizeNickname(userName)) {
                  setUserName(isEn ? 'Friend' : 'Rakan');
                }
                setStep((s) => (s === 1 ? 2 : 3));
              }}
              className="inline-flex items-center gap-1.5 min-h-[48px] px-5 py-2.5 text-sm font-semibold rounded-2xl bg-[#EE855E] hover:bg-[#DF724A] text-white cursor-pointer"
            >
              <span>{isEn ? 'Next' : 'Seterusnya'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 min-h-[48px] px-5 py-2.5 text-sm font-semibold rounded-2xl bg-[#6FA69A] hover:bg-[#5B9185] text-white cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{isEn ? 'Finish & Open Morning Glow' : 'Siap & Buka Morning Glow'}</span>
              <Sparkles className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
