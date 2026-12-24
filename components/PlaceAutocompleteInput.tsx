'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import type { PlaceSuggestionItem } from '@/app/api/places-autocomplete/route';

interface PlaceAutocompleteInputProps {
  id: string;
  value: string;
  placeholder: string;
  language?: string;
  iconColorClass?: string;
  onChangeText: (text: string) => void;
  onSelectPlace: (place: { label: string; lat?: number; lon?: number }) => void;
  onEnterSubmit?: () => void;
}

export default function PlaceAutocompleteInput({
  id,
  value,
  placeholder,
  language = 'ms',
  iconColorClass = 'text-[#EE855E]',
  onChangeText,
  onSelectPlace,
  onEnterSubmit,
}: PlaceAutocompleteInputProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<PlaceSuggestionItem[]>([]);
  const [resolving, setResolving] = useState(false);

  const sessionTokenRef = useRef<string>('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const skipNextSearchRef = useRef(false);

  const getSessionToken = () => {
    if (!sessionTokenRef.current) {
      sessionTokenRef.current =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
    return sessionTokenRef.current;
  };

  useEffect(() => {
    const handleOutside = (ev: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }
    const q = value.trim();
    if (q.length < 3 || !open) {
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/places-autocomplete?q=${encodeURIComponent(q)}&lang=${encodeURIComponent(
            language === 'en' ? 'en' : 'ms'
          )}&sessionToken=${encodeURIComponent(getSessionToken())}`,
          { cache: 'no-store' }
        );
        if (res.ok) {
          const data = (await res.json()) as { suggestions?: PlaceSuggestionItem[] };
          setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
        }
      } catch {
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [value, open, language]);

  const handleChoose = async (item: PlaceSuggestionItem) => {
    skipNextSearchRef.current = true;
    setOpen(false);
    setSuggestions([]);
    onChangeText(item.label);

    if (typeof item.lat === 'number' && typeof item.lon === 'number') {
      sessionTokenRef.current = '';
      onSelectPlace({ label: item.label, lat: item.lat, lon: item.lon });
      return;
    }

    setResolving(true);
    try {
      const res = await fetch(
        `/api/places-autocomplete?placeId=${encodeURIComponent(
          item.placeId
        )}&lang=${encodeURIComponent(
          language === 'en' ? 'en' : 'ms'
        )}&sessionToken=${encodeURIComponent(getSessionToken())}`,
        { cache: 'no-store' }
      );
      sessionTokenRef.current = '';
      if (res.ok) {
        const resolved = (await res.json()) as { label?: string; lat?: number; lon?: number };
        onSelectPlace({
          label: resolved.label || item.label,
          lat: resolved.lat,
          lon: resolved.lon,
        });
        return;
      }
    } catch {
      // Fallback to chosen label only
    } finally {
      setResolving(false);
    }
    onSelectPlace({ label: item.label });
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative flex items-center">
        <MapPin className={`w-4 h-4 absolute start-3 pointer-events-none ${iconColorClass}`} />
        <input
          id={id}
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const next = e.target.value;
            onChangeText(next);
            if (next.trim().length < 3) {
              setSuggestions([]);
            }
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && value.trim()) {
              e.preventDefault();
              setOpen(false);
              onEnterSubmit?.();
            }
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full ps-9 pe-9 py-2.5 min-h-[44px] text-sm sm:text-[15px] text-[#3B2E26] dark:text-[#F5EDE4] bg-[#FDF7EE] dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] rounded-xl focus:outline-none focus:bg-white dark:focus:bg-[#231C16] focus:border-[#EE855E]"
        />
        {(loading || resolving) && (
          <Loader2 className="w-4 h-4 animate-spin text-[#EE855E] absolute end-3 pointer-events-none" />
        )}
      </div>

      {open && value.trim().length >= 3 && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-40 mt-1.5 w-full rounded-2xl bg-[#FFF9F1] dark:bg-[#231C16] border border-[#E6D6C2] dark:border-[#3A3027] shadow-[0_12px_28px_rgba(59,46,38,0.16)] overflow-hidden divide-y divide-[#EFE3D1] dark:divide-[#3A3027]"
        >
          {suggestions.map((item) => (
            <li key={item.placeId}>
              <button
                type="button"
                onClick={() => void handleChoose(item)}
                className="w-full text-start px-3.5 py-2.5 min-h-[44px] hover:bg-[#FAD7C7]/40 dark:hover:bg-[#33271F] transition-colors cursor-pointer"
              >
                <p className="text-sm font-semibold text-[#3B2E26] dark:text-[#F5EDE4] truncate">
                  {item.mainText}
                </p>
                {item.secondaryText && (
                  <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A] truncate mt-0.5">
                    {item.secondaryText}
                  </p>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
