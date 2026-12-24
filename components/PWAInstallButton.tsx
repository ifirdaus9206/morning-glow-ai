'use client';

import React, { useEffect, useState } from 'react';
import { Check, Download, RefreshCw, Share, Smartphone, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePWAInstall() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (typeof window === 'undefined') return;
      if (window.matchMedia('(display-mode: standalone)').matches) {
        setIsInstalled(true);
      }
      const ua = navigator.userAgent;
      const ios =
        /iPad|iPhone|iPod/.test(ua) &&
        !(window as unknown as { MSStream?: unknown }).MSStream;
      setIsIOS(ios);
    }, 0);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const triggerInstall = async () => {
    if (!installPrompt) return false;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      setIsInstalled(true);
      return true;
    }
    return false;
  };

  return {
    canInstall: Boolean(installPrompt),
    isInstalled,
    isIOS,
    triggerInstall,
  };
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { canInstall, isInstalled, isIOS, triggerInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B7F72] dark:text-[#8EC8B9] px-3 py-1.5 rounded-xl bg-[#DFEAD9] dark:bg-[#223225] border border-[#CEE0C6] dark:border-[#3E5743]">
        <Check className="w-3.5 h-3.5" />
        <span>Dipasang</span>
      </span>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          if (canInstall) {
            void triggerInstall();
          } else {
            setShowGuide((prev) => !prev);
          }
        }}
        className={`inline-flex items-center justify-center gap-2 font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
          compact
            ? 'px-3 py-2 text-xs text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FFF8EE] dark:bg-[#2A231E] hover:bg-white dark:hover:bg-[#352C26] border-[#DFD2C2] dark:border-[#443830]'
            : 'px-4 py-2.5 text-sm text-white bg-[#4E8577] hover:bg-[#3F7164] border-transparent shadow-sm'
        }`}
      >
        {canInstall ? <Download className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
        <span>Pasang ke Telefon</span>
      </button>

      {showGuide && !canInstall && (
        <div className="absolute end-0 bottom-full mb-2 w-72 p-4 rounded-2xl bg-[#FFF9F1] dark:bg-[#231D19] border border-[#E7D8C5] dark:border-[#3A3029] shadow-[0_12px_32px_rgba(30,20,10,0.22)] z-50 text-start space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
              Pasang MorningGlow (PWA)
            </p>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Tutup panduan pasang"
              className="p-1 text-[#8C7B6E] hover:text-[#3B2E26] dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {isIOS ? (
            <p className="text-xs text-[#6B5A4E] dark:text-[#B9A99B] leading-relaxed">
              Pada Safari iPhone/iPad: ketik ikon <Share className="inline w-3.5 h-3.5 mx-0.5" />{' '}
              <strong>Kongsi</strong> di bahagian bawah, kemudian pilih{' '}
              <strong>Tambah ke Skrin Utama</strong>.
            </p>
          ) : (
            <p className="text-xs text-[#6B5A4E] dark:text-[#B9A99B] leading-relaxed">
              Pada Chrome/Edge Android atau komputer: buka menu pelayar (⋮) dan pilih{' '}
              <strong>Pasang Apl / Tambah ke Skrin Utama</strong>.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function OfflineIndicator({ onRetryOnline }: { onRetryOnline?: () => void }) {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const syncStatus = () => {
      const offlineNow = !navigator.onLine;
      setIsOffline((prev) => {
        if (prev && !offlineNow && onRetryOnline) {
          onRetryOnline();
        }
        return offlineNow;
      });
    };
    const timer = setTimeout(syncStatus, 0);
    window.addEventListener('online', syncStatus);
    window.addEventListener('offline', syncStatus);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('online', syncStatus);
      window.removeEventListener('offline', syncStatus);
    };
  }, [onRetryOnline]);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-5 end-4 z-50 flex items-center gap-3 px-4 py-2 rounded-2xl bg-[#3B2E26] text-white text-xs font-semibold shadow-lg border border-[#5B483D]"
    >
      <WifiOff className="w-4 h-4 text-[#F3C56E] shrink-0" />
      <span>Mod Luar Talian · Data tempatan masih disimpan</span>
      <button
        type="button"
        onClick={() => {
          if (navigator.onLine) {
            setIsOffline(false);
            onRetryOnline?.();
          } else {
            onRetryOnline?.();
          }
        }}
        className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-xl bg-[#EE855E] hover:bg-[#DF724A] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Cuba Semula</span>
      </button>
    </div>
  );
}
