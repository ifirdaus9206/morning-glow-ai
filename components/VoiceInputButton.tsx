'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Square } from 'lucide-react';
import { safeFetchJson } from '@/lib/safeFetch';
import type { AppLanguage } from '@/lib/types';

interface SpeechRecognitionAlt {
  transcript?: string;
}
interface SpeechRecognitionResultLike {
  [index: number]: SpeechRecognitionAlt;
}
interface SpeechRecognitionEventLike {
  results?: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

interface VoiceInputButtonProps {
  onTranscript: (text: string) => void;
  language?: AppLanguage;
  disabled?: boolean;
  title?: string;
  compact?: boolean;
  className?: string;
}

export default function VoiceInputButton({
  onTranscript,
  language = 'ms',
  disabled = false,
  title = 'Cakap guna mikrofon',
  compact = false,
  className = '',
}: VoiceInputButtonProps) {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const speechRecRef = useRef<SpeechRecognitionLike | null>(null);
  const maxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const errTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const clearTimer = () => {
    if (maxTimerRef.current) {
      clearTimeout(maxTimerRef.current);
      maxTimerRef.current = null;
    }
  };

  const cleanupStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimer();
      if (errTimerRef.current) {
        clearTimeout(errTimerRef.current);
        errTimerRef.current = null;
      }
      cleanupStream();
      try {
        speechRecRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const flashError = (msg: string) => {
    if (!mountedRef.current) return;
    setErrorMsg(msg);
    if (errTimerRef.current) clearTimeout(errTimerRef.current);
    errTimerRef.current = setTimeout(() => {
      if (mountedRef.current) setErrorMsg(null);
    }, 4000);
  };

  const stopRecording = () => {
    clearTimer();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      return;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      speechRecRef.current = null;
    }
    setRecording(false);
  };

  const startRecording = async () => {
    setErrorMsg(null);

    // Primary path: MediaRecorder -> /api/transcribe (supports Malay & English accurately)
    if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
        const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
        const recorder = chosenMime
          ? new MediaRecorder(stream, { mimeType: chosenMime })
          : new MediaRecorder(stream);

        chunksRef.current = [];
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
        };

        recorder.onstop = async () => {
          cleanupStream();
          setRecording(false);
          const blob = new Blob(chunksRef.current, { type: chosenMime || 'audio/webm' });
          chunksRef.current = [];
          if (blob.size < 300) return;

          setProcessing(true);
          try {
            const base64 = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(String(reader.result || ''));
              reader.onerror = () => reject(new Error('Gagal membaca rakaman.'));
              reader.readAsDataURL(blob);
            });
            const result = await safeFetchJson<{ transcript?: string; error?: string }>(
              '/api/transcribe',
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  audioBase64: base64,
                  mimeType: blob.type || chosenMime || 'audio/webm',
                  language,
                }),
              },
              25000
            );
            if (!mountedRef.current) return;
            if (!result.ok) {
              throw new Error(result.error || 'Gagal menukar suara ke teks.');
            }
            if (result.data?.transcript && result.data.transcript.trim()) {
              onTranscript(result.data.transcript.trim());
            } else {
              flashError('Suara kurang jelas, sila cuba lagi.');
            }
          } catch (err) {
            flashError(err instanceof Error ? err.message : 'Gagal memproses suara.');
          } finally {
            if (mountedRef.current) setProcessing(false);
          }
        };

        recorder.start();
        setRecording(true);
        // Auto-stop after 20s to save tokens & prevent accidental open mics
        maxTimerRef.current = setTimeout(stopRecording, 20000);
        return;
      } catch {
        cleanupStream();
        // Fall through to Web Speech API
      }
    }

    // Fallback: Browser Web Speech API
    const SpeechRecCtor =
      (
        window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionLike;
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      flashError('Pelayar ini tidak menyokong rakaman mikrofon.');
      return;
    }

    try {
      const rec = new SpeechRecCtor();
      rec.lang = language === 'en' ? 'en-US' : 'ms-MY';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const text = ev.results?.[0]?.[0]?.transcript?.trim();
        if (text) onTranscript(text);
      };
      rec.onerror = () => {
        flashError('Sila benarkan akses mikrofon pelayar anda.');
      };
      rec.onend = () => {
        setRecording(false);
        speechRecRef.current = null;
      };
      speechRecRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      flashError('Tidak dapat memulakan mikrofon.');
    }
  };

  const handleClick = () => {
    if (processing || disabled) return;
    if (recording) {
      stopRecording();
    } else {
      void startRecording();
    }
  };

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || processing}
        title={recording ? 'Hentikan rakaman' : title}
        aria-label={recording ? 'Hentikan rakaman suara' : title}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0 ${
          compact ? 'min-w-[44px] min-h-[44px] p-2' : 'min-h-[44px] px-3.5 py-2 text-sm'
        } ${
          recording
            ? 'bg-[#C25D3A] text-white animate-pulse'
            : processing
              ? 'bg-[#F5ECDE] dark:bg-[#2E251D] text-[#6B5A4E] dark:text-[#D4C5B9] border border-[#EBDCCB] dark:border-[#3A3027]'
              : 'bg-[#FFF9F1] dark:bg-[#2E251D] hover:bg-[#FAD7C7]/55 text-[#4E8577] dark:text-[#86C3B4] border border-[#EBDCCB] dark:border-[#3A3027]'
        }`}
      >
        {processing ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : recording ? (
          <Square className="w-4 h-4 fill-current" />
        ) : (
          <Mic className="w-4 h-4" />
        )}
        {!compact && (
          <span>{processing ? 'Menukar...' : recording ? 'Henti' : 'Suara'}</span>
        )}
      </button>

      {errorMsg && (
        <span
          role="alert"
          className="absolute bottom-full mb-1.5 end-0 z-30 whitespace-nowrap rounded-lg bg-[#3B2E26] text-white text-xs px-2.5 py-1.5 shadow-md"
        >
          {errorMsg}
        </span>
      )}
    </div>
  );
}
