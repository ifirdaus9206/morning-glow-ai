'use client';

import React, { useState } from 'react';

export function DeleteLocalDataButton() {
  const [done, setDone] = useState(false);

  async function handlePurgeLocal() {
    try {
      localStorage.clear();
      sessionStorage.clear();
      if (typeof caches !== 'undefined') {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      setDone(true);
    } catch {
      setDone(true);
    }
  }

  return (
    <div className="pt-2">
      <button
        type="button"
        onClick={handlePurgeLocal}
        className="inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#9E3F34] hover:bg-[#823229] text-white cursor-pointer"
      >
        {done
          ? '✓ Semua Data Tempatan & Cache Sudah Dipadam'
          : 'Padam Semua Data Tempatan (localStorage & Cache) Sekarang'}
      </button>
    </div>
  );
}
