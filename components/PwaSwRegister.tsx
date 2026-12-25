'use client';

import { useEffect } from 'react';

export function PwaSwRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Abaikan secara senyap jika pelayar menyekat SW (contoh: mod inkognito tertentu)
    });
  }, []);

  return null;
}
