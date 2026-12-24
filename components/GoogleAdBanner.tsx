'use client';

import React, { useEffect, useRef } from 'react';
import { Crown, Megaphone, Sparkles } from 'lucide-react';
import type { PlanTier } from '@/lib/types';

interface GoogleAdBannerProps {
  planTier: PlanTier;
  onUpgradeClick: () => void;
  proPriceRM: number;
  annualProPriceRM?: number;
  dailyAdIndex?: number;
  dailyAdLimit?: number;
  placement?: 'top' | 'bottom';
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '';
const ADSENSE_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT || '';

export default function GoogleAdBanner({
  planTier,
  onUpgradeClick,
  proPriceRM,
  annualProPriceRM = 24,
  dailyAdIndex = 1,
  dailyAdLimit = 8,
  placement = 'bottom',
}: GoogleAdBannerProps) {
  const pushedRef = useRef(false);
  const isLiveAdSense = Boolean(ADSENSE_CLIENT && ADSENSE_SLOT);

  useEffect(() => {
    if (planTier !== 'percuma' || !isLiveAdSense || pushedRef.current) return;
    try {
      const existingScript = document.querySelector(
        `script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]`
      );
      if (!existingScript) {
        const script = document.createElement('script');
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
          ADSENSE_CLIENT
        )}`;
        document.head.appendChild(script);
      }
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedRef.current = true;
    } catch {
      // Ignore ad-blocker or sandbox script restrictions silently
    }
  }, [planTier, isLiveAdSense]);

  if (planTier !== 'percuma') {
    return null;
  }

  const shownSlot = Math.min(Math.max(1, dailyAdIndex), dailyAdLimit);

  return (
    <aside
      aria-label="Google Ads"
      className={`rounded-2xl border border-[#E7D8C4] dark:border-[#3E3228] bg-[#FFF8EE] dark:bg-[#231C16] px-4 py-3.5 shadow-[0_3px_12px_rgba(92,70,50,0.05)] ${
        placement === 'top' ? 'mb-5' : 'mt-7'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#FCE7B8] dark:bg-[#3A2E1E] border border-[#EED08E] dark:border-[#544329] flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4 text-[#B87318] dark:text-[#F2C97D]" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-[#6B4A14] dark:text-[#F2C97D] bg-[#FCE7B8] dark:bg-[#3A2E1E] rounded-md">
                Iklan · Google Ads
              </span>
              <span className="text-xs font-mono font-semibold text-[#7A6A5E] dark:text-[#B8A89A]">
                Slot {shownSlot}/{dailyAdLimit} hari ini · Pelan Biasa
              </span>
            </div>

            {isLiveAdSense ? (
              <div className="pt-1 overflow-hidden">
                <ins
                  className="adsbygoogle"
                  style={{ display: 'block', minHeight: '60px' }}
                  data-ad-client={ADSENSE_CLIENT}
                  data-ad-slot={ADSENSE_SLOT}
                  data-ad-format="auto"
                  data-full-width-responsive="true"
                />
              </div>
            ) : (
              <p className="text-sm text-[#5A4B40] dark:text-[#D4C5B9] leading-relaxed">
                Pelan Biasa memaparkan hingga <strong>{dailyAdLimit} iklan sehari</strong>. Naik
                taraf ke <strong>Pro (RM {annualProPriceRM}/bln Tahunan</strong> · RM{' '}
                {proPriceRM.toFixed(2)}/bln) atau <strong>Keluarga</strong> untuk 0 iklan.
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onUpgradeClick}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-xl shadow-[0_3px_10px_rgba(238,133,94,0.28)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Crown className="w-4 h-4" />
          <span>Buang Iklan · RM {annualProPriceRM}/bln</span>
          <Sparkles className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}
