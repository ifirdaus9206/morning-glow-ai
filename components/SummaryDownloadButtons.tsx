'use client';

import React, { useState } from 'react';
import { Check, FileDown, FileText } from 'lucide-react';

interface SummaryDownloadButtonsProps {
  onDownloadPdf: () => void;
  onDownloadText: () => void;
  compact?: boolean;
}

export default function SummaryDownloadButtons({
  onDownloadPdf,
  onDownloadText,
  compact = false,
}: SummaryDownloadButtonsProps) {
  const [doneType, setDoneType] = useState<'pdf' | 'txt' | null>(null);

  const handlePdf = () => {
    onDownloadPdf();
    setDoneType('pdf');
    setTimeout(() => setDoneType((prev) => (prev === 'pdf' ? null : prev)), 2200);
  };

  const handleTxt = () => {
    onDownloadText();
    setDoneType('txt');
    setTimeout(() => setDoneType((prev) => (prev === 'txt' ? null : prev)), 2200);
  };

  const sizeClass = compact
    ? 'min-h-[38px] px-3 py-1.5 text-xs rounded-xl'
    : 'min-h-[44px] px-4 py-2 text-xs sm:text-sm rounded-2xl';

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handlePdf}
        className={`inline-flex items-center justify-center gap-1.5 font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer bg-[#FFF9F1] dark:bg-[#2B221B] hover:bg-[#FAD7C7]/50 dark:hover:bg-[#3A2C22] text-[#C85A32] dark:text-[#F49A76] border border-[#ECC3AB] dark:border-[#4E3B2F] ${sizeClass}`}
      >
        {doneType === 'pdf' ? (
          <Check className="w-4 h-4 text-[#4E8577]" />
        ) : (
          <FileDown className="w-4 h-4" />
        )}
        <span>{doneType === 'pdf' ? 'PDF Dimuat Turun' : 'Muat Turun PDF'}</span>
      </button>

      <button
        type="button"
        onClick={handleTxt}
        className={`inline-flex items-center justify-center gap-1.5 font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer bg-[#FFF9F1] dark:bg-[#2B221B] hover:bg-[#E7F0EC] dark:hover:bg-[#25332E] text-[#446D62] dark:text-[#8EC8B9] border border-[#C6DCD5] dark:border-[#354E46] ${sizeClass}`}
      >
        {doneType === 'txt' ? (
          <Check className="w-4 h-4 text-[#4E8577]" />
        ) : (
          <FileText className="w-4 h-4" />
        )}
        <span>{doneType === 'txt' ? 'Teks Dimuat Turun' : 'Muat Turun Teks'}</span>
      </button>
    </div>
  );
}
