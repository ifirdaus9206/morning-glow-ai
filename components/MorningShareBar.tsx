'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, Send, Share2 } from 'lucide-react';
import type {
  CarryItem,
  DepartureConfig,
  MotivationState,
  ScheduleItem,
  WeatherData,
} from '@/lib/types';
import SummaryDownloadButtons from './SummaryDownloadButtons';

interface MorningShareBarProps {
  userName: string;
  dateLabel?: string;
  weather: WeatherData | null;
  departure: DepartureConfig;
  schedule: ScheduleItem[];
  carryItems?: CarryItem[];
  motivation?: MotivationState;
  onDownloadPdf?: () => void;
  onDownloadText?: () => void;
}

function computeFallbackDeparture(departure: DepartureConfig): string {
  if (departure.liveTraffic?.recommendedDeparture) {
    return departure.liveTraffic.recommendedDeparture;
  }
  const [h, m] = (departure.arrivalTime || '09:00').split(':').map(Number);
  const arriveMins = (h || 9) * 60 + (m || 0);
  const trafficExtra =
    departure.traffic === 'sesak' ? 15 : departure.traffic === 'sederhana' ? 8 : 0;
  const totalSub =
    (departure.travelMinutes || 25) + (departure.prepBufferMinutes || 15) + trafficExtra;
  const depMins = (arriveMins - totalSub + 1440) % 1440;
  const dh = String(Math.floor(depMins / 60)).padStart(2, '0');
  const dm = String(depMins % 60).padStart(2, '0');
  return `${dh}:${dm}`;
}

export default function MorningShareBar({
  userName,
  dateLabel,
  weather,
  departure,
  schedule,
  carryItems,
  motivation,
  onDownloadPdf,
  onDownloadText,
}: MorningShareBarProps) {
  const [copied, setCopied] = useState(false);

  const shareText = useMemo(() => {
    const depTime = computeFallbackDeparture(departure);
    const weatherLine = weather
      ? `Cuaca ${weather.city}: ${weather.tempC}°C (${weather.conditionLabel}, hujan ${weather.rainChance}%)`
      : 'Cuaca: Belum dikemas kini';
    const topTasks = schedule
      .filter((s) => !s.completed)
      .slice(0, 3)
      .map((s) => `• ${s.time} ${s.title}`)
      .join('\n');
    const pendingCarry = (carryItems || []).filter((c) => !c.checked).map((c) => c.label);

    return [
      `Ringkasan Pagi MorningGlow${dateLabel ? ` (${dateLabel})` : ''}${userName ? ` — ${userName}` : ''}`,
      weatherLine,
      departure.destination
        ? `Bertolak: ${depTime} → ${departure.destination}`
        : `Cadangan bertolak: ${depTime}`,
      topTasks ? `Fokus Utama:\n${topTasks}` : 'Tiada tugasan aktif lagi hari ini.',
      pendingCarry.length > 0 ? `Barang Dibawa: ${pendingCarry.join(', ')}` : '',
      motivation?.focusAction ? `Tindakan Fokus: ${motivation.focusAction}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [userName, dateLabel, weather, departure, schedule, carryItems, motivation]);

  const encoded = encodeURIComponent(shareText);
  const whatsappHref = `https://wa.me/?text=${encoded}`;
  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(
    'https://morningglow.app'
  )}&text=${encoded}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#1B7A43] dark:text-[#6EE79E] border border-[#25D366]/30 transition-colors"
      >
        <Share2 className="w-3.5 h-3.5" />
        <span>WhatsApp</span>
      </a>
      <a
        href={telegramHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-[#229ED9]/15 hover:bg-[#229ED9]/25 text-[#176E99] dark:text-[#7CCBF2] border border-[#229ED9]/30 transition-colors"
      >
        <Send className="w-3.5 h-3.5" />
        <span>Telegram</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-[#FFF9F1] dark:bg-[#2B221B] hover:bg-[#F3E8D8] border border-[#E7D8C3] dark:border-[#3E3228] text-[#5A4B40] dark:text-[#D4C5B9] cursor-pointer"
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-[#6FA69A]" />
        ) : (
          <Copy className="w-3.5 h-3.5" />
        )}
        <span>{copied ? 'Disalin' : 'Salin Ringkasan'}</span>
      </button>
      {onDownloadPdf && onDownloadText && (
        <SummaryDownloadButtons
          compact
          onDownloadPdf={onDownloadPdf}
          onDownloadText={onDownloadText}
        />
      )}
    </div>
  );
}
