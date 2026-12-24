'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileSearch,
  Globe,
  Loader2,
  Play,
  Search,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useI18n } from '@/lib/i18nContext';
import { safeFetchJson } from '@/lib/safeFetch';
import StructuredAiCard from './StructuredAiCard';
import VoiceInputButton from './VoiceInputButton';
import type {
  AppLanguage,
  ResearchRecord,
  ResearchSource,
  ResearchStepLog,
  ResearchStyle,
} from '@/lib/types';

interface DeepResearchViewProps {
  language: AppLanguage;
  history: ResearchRecord[];
  initialPrompt?: string;
  onConsumeInitialPrompt?: () => void;
  onTrackAiCall?: () => void;
  onSaveRecord: (record: ResearchRecord) => void;
  onUpdateRecord: (id: string, partial: Partial<ResearchRecord>) => void;
  onDeleteRecord: (id: string) => void;
}

const OPEN_TOPICS_BY_LANG: Partial<Record<AppLanguage, string[]>> = {
  ms: [
    'Bandingkan pelaburan ASB, Tabung Haji dan KWSP Akaun Fleksibel untuk simpanan kecemasan keluarga 2026',
    'Resipi bekal sekolah berkhasiat bawah RM 5 yang anak suka dan siap dalam 15 minit',
    'Langkah pembaikan awal jika penyaman udara rumah tidak sejuk sebelum panggil juruteknik',
    'Tip memilih telefon pintar terbaik bawah RM 1,200 dengan kamera dan bateri tahan lama',
    'Bagaimana cara melatih anak 7 tahun mengurus masa belajar tanpa tekanan di rumah?',
    'Pelan percutian keluarga 3 hari 2 malam mesra bajet di Pulau Pinang atau Melaka',
  ],
  en: [
    'Compare index ETFs vs high-yield savings accounts for a 5-year family emergency fund',
    'Quick 15-minute high-protein kids school lunchbox ideas under $3 per serving',
    'Safe first troubleshooting steps when a home air conditioner stops cooling',
    'Best budget smartphones under $300 with strong battery life and camera quality',
    'Evidence-based strategies to help an 8-year-old build focused homework habits',
    'Family-friendly 3-day weekend itinerary ideas on a moderate budget',
  ],
};

let idSeq = 0;
function createClientId(prefix: string): string {
  idSeq += 1;
  return `${prefix}-${idSeq}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function DeepResearchView({
  language,
  history,
  initialPrompt,
  onConsumeInitialPrompt,
  onTrackAiCall,
  onSaveRecord,
  onUpdateRecord,
  onDeleteRecord,
}: DeepResearchViewProps) {
  const { t, meta } = useI18n();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'search' | 'deep'>('search');
  const [style, setStyle] = useState<ResearchStyle>('mendalam');
  const [collaborative, setCollaborative] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(history[0]?.id ?? null);
  const [planFeedback, setPlanFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);

  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const consumedPromptRef = useRef<string>('');

  const activeRecord = history.find((r) => r.id === activeId) ?? null;
  const sampleTopics = OPEN_TOPICS_BY_LANG[language] ?? OPEN_TOPICS_BY_LANG.en!;

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    };
  }, []);

  const pollInteraction = useCallback(
    (recordId: string, interactionId: string, isPlanningPhase: boolean) => {
      const pollOnce = async () => {
        try {
          const result = await safeFetchJson<{
            status?: string;
            reportMarkdown?: string;
            steps?: ResearchStepLog[];
            sources?: ResearchSource[];
            error?: string;
          }>(`/api/research/${encodeURIComponent(interactionId)}`, { cache: 'no-store' }, 20000);

          if (!result.ok || !result.data) {
            onUpdateRecord(recordId, {
              status: 'failed',
              error: result.error || 'Gagal menyemak status penyelidikan.',
            });
            return;
          }
          const data = result.data;

          const steps: ResearchStepLog[] = Array.isArray(data.steps) ? data.steps : [];
          const sources: ResearchSource[] = Array.isArray(data.sources) ? data.sources : [];

          if (data.status === 'completed') {
            if (isPlanningPhase) {
              onUpdateRecord(recordId, {
                interactionId,
                status: 'awaiting_approval',
                planText: data.reportMarkdown || '',
                steps,
                sources,
              });
            } else {
              onUpdateRecord(recordId, {
                interactionId,
                status: 'completed',
                reportMarkdown: data.reportMarkdown || '',
                steps,
                sources,
              });
            }
            return;
          }

          if (data.status === 'failed') {
            onUpdateRecord(recordId, {
              status: 'failed',
              steps,
              error: data.error || 'Ejen penyelidikan gagal.',
            });
            return;
          }

          onUpdateRecord(recordId, {
            status: isPlanningPhase ? 'planning' : 'in_progress',
            steps:
              steps.length > 0
                ? steps
                : [
                    {
                      id: 'running',
                      type: 'system',
                      label: t.researchView.statusRunning,
                    },
                  ],
            sources,
          });

          pollTimerRef.current = setTimeout(() => {
            void pollOnce();
          }, 4000);
        } catch (err) {
          onUpdateRecord(recordId, {
            status: 'failed',
            error: err instanceof Error ? err.message : 'Ralat rangkaian.',
          });
        }
      };

      void pollOnce();
    },
    [onUpdateRecord, t.researchView.statusRunning]
  );

  const runResearchQuery = useCallback(
    async (promptText: string) => {
      const trimmed = promptText.trim();
      if (!trimmed) return;

      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      setSubmitting(true);

      const recordId = createClientId('res');
      const initialRecord: ResearchRecord = {
        id: recordId,
        query: trimmed,
        mode,
        collaborative: mode === 'deep' ? collaborative : false,
        status: mode === 'deep' && collaborative ? 'planning' : 'in_progress',
        steps: [
          {
            id: 'init',
            type: 'system',
            label: t.researchView.statusRunning,
            detail: trimmed,
          },
        ],
        reportMarkdown: '',
        sources: [],
        createdAt: new Date().toLocaleTimeString(meta.bcp47, {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      onSaveRecord(initialRecord);
      setActiveId(recordId);

      try {
        const result = await safeFetchJson<{
          interactionId?: string;
          steps?: ResearchStepLog[];
          reportMarkdown?: string;
          sources?: ResearchSource[];
          error?: string;
        }>(
          '/api/research',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              query: trimmed,
              mode,
              style,
              language,
              collaborative: mode === 'deep' ? collaborative : false,
            }),
          },
          45000
        );

        if (!result.ok || !result.data) {
          onUpdateRecord(recordId, {
            status: 'failed',
            error: result.error || 'Permintaan penyelidikan gagal.',
          });
          setSubmitting(false);
          return;
        }
        const data = result.data;

        onTrackAiCall?.();

        if (mode === 'search') {
          onUpdateRecord(recordId, {
            interactionId: data.interactionId,
            status: 'completed',
            steps: data.steps || [],
            reportMarkdown: data.reportMarkdown || '',
            sources: data.sources || [],
          });
          setQuery('');
          setSubmitting(false);
          return;
        }

        onUpdateRecord(recordId, {
          interactionId: data.interactionId,
          status: collaborative ? 'planning' : 'in_progress',
        });
        setQuery('');
        setSubmitting(false);

        const nextInteractionId = data.interactionId;
        if (nextInteractionId) {
          pollTimerRef.current = setTimeout(() => {
            pollInteraction(recordId, nextInteractionId, collaborative);
          }, 3000);
        }
      } catch (err) {
        onUpdateRecord(recordId, {
          status: 'failed',
          error: err instanceof Error ? err.message : 'Ralat rangkaian.',
        });
        setSubmitting(false);
      }
    },
    [
      collaborative,
      language,
      meta.bcp47,
      mode,
      onSaveRecord,
      onTrackAiCall,
      onUpdateRecord,
      pollInteraction,
      style,
      t.researchView.statusRunning,
    ]
  );

  // Automatically pick up a prompt passed from Utama's Quick Ask AI bar
  useEffect(() => {
    const clean = (initialPrompt || '').trim();
    if (!clean || consumedPromptRef.current === clean) return;
    consumedPromptRef.current = clean;
    const timer = setTimeout(() => {
      setQuery(clean);
      onConsumeInitialPrompt?.();
      void runResearchQuery(clean);
    }, 0);
    return () => clearTimeout(timer);
  }, [initialPrompt, onConsumeInitialPrompt, runResearchQuery]);

  const handleStartResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !query.trim()) return;
    await runResearchQuery(query);
  };

  const handleContinuePlan = async (approveAndRun: boolean) => {
    if (!activeRecord?.interactionId || submitting) return;
    if (!approveAndRun && !planFeedback.trim()) return;

    if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    setSubmitting(true);

    const nextPrompt = approveAndRun
      ? `The plan looks good. Please execute the full research now with complete citations in ${meta.aiLanguageName}.`
      : planFeedback.trim();

    onUpdateRecord(activeRecord.id, {
      status: approveAndRun ? 'in_progress' : 'planning',
      steps: [
        ...activeRecord.steps,
        {
          id: createClientId('cont'),
          type: 'system',
          label: t.researchView.statusRunning,
        },
      ],
    });

    try {
      const result = await safeFetchJson<{
        interactionId?: string;
        error?: string;
      }>(
        '/api/research',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: nextPrompt,
            mode: 'deep',
            style,
            language,
            collaborative: !approveAndRun,
            previousInteractionId: activeRecord.interactionId,
          }),
        },
        45000
      );

      if (!result.ok || !result.data) {
        onUpdateRecord(activeRecord.id, {
          status: 'failed',
          error: result.error || 'Gagal meneruskan pelan penyelidikan.',
        });
        setSubmitting(false);
        return;
      }
      const data = result.data;

      setPlanFeedback('');
      const newInteractionId = data.interactionId;
      onUpdateRecord(activeRecord.id, {
        interactionId: newInteractionId,
        status: approveAndRun ? 'in_progress' : 'planning',
      });
      setSubmitting(false);

      if (newInteractionId) {
        pollTimerRef.current = setTimeout(() => {
          pollInteraction(activeRecord.id, newInteractionId, !approveAndRun);
        }, 3000);
      }
    } catch (err) {
      onUpdateRecord(activeRecord.id, {
        status: 'failed',
        error: err instanceof Error ? err.message : 'Ralat rangkaian.',
      });
      setSubmitting(false);
    }
  };

  const handleCopyReport = async () => {
    if (!activeRecord?.reportMarkdown) return;
    try {
      await navigator.clipboard.writeText(activeRecord.reportMarkdown);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6FA69A] mb-1">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Terbuka untuk Semua Topik &amp; Soalan · Carian Web Langsung</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2E26] dark:text-[#F5EDE4] tracking-tight">
          Tanya &amp; Penyelidikan Mendalam AI
        </h1>
        <p className="text-[15px] text-[#7A6A5E] dark:text-[#B8A89A] mt-1">
          Tanya apa sahaja — kewangan, kesihatan, pembelajaran anak, resipi, pembaikan rumah,
          perniagaan, teknologi atau berita semasa. AI menjawab secara langsung berserta rujukan
          web sahih.
        </p>
      </div>

      <section className="bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl p-6 shadow-[0_6px_18px_rgba(92,70,50,0.05)] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F3E9DB] dark:bg-[#1A1511] rounded-full self-start">
            <button
              type="button"
              onClick={() => setMode('search')}
              className={`px-4 py-1.5 text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'search'
                  ? 'bg-[#6FA69A] text-white'
                  : 'text-[#6B5A4E] dark:text-[#B8A89A] hover:text-[#3B2E26]'
              }`}
            >
              {t.researchView.liveSearchTab}
            </button>
            <button
              type="button"
              onClick={() => setMode('deep')}
              className={`px-4 py-1.5 text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'deep'
                  ? 'bg-[#EE855E] text-white'
                  : 'text-[#6B5A4E] dark:text-[#B8A89A] hover:text-[#3B2E26]'
              }`}
            >
              {t.researchView.deepResearchTab}
            </button>
          </div>

          {/* Style selector: Ringkas / Mendalam / Pelan Tindakan */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#7A6A5E] dark:text-[#B8A89A]">
              Gaya Jawapan:
            </span>
            {(
              [
                { id: 'ringkas', label: 'Ringkas' },
                { id: 'mendalam', label: 'Mendalam' },
                { id: 'tindakan', label: 'Pelan Tindakan' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStyle(opt.id)}
                className={`px-3 py-1 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  style === opt.id
                    ? 'bg-[#3B2E26] dark:bg-[#EE855E] text-white border-[#3B2E26] dark:border-[#EE855E]'
                    : 'bg-[#FDF7EE] dark:bg-[#1A1511] text-[#6B5A4E] dark:text-[#B8A89A] border-[#EBDCCB] dark:border-[#3A3027]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {mode === 'deep' && (
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#5A4B40] dark:text-[#D4C5B9] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={collaborative}
              onChange={(e) => setCollaborative(e.target.checked)}
              className="rounded border-[#D9C9B6] accent-[#EE855E]"
            />
            <span>{t.researchView.reviewPlanFirst}</span>
          </label>
        )}

        <form onSubmit={handleStartResearch} className="space-y-3">
          <label htmlFor="research-prompt" className="sr-only">
            Tanya AI apa sahaja
          </label>
          <textarea
            id="research-prompt"
            rows={3}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tanya apa sahaja soalan anda (cth: cara baiki paip bocor, resipi makan malam sihat, bandingkan pelaburan, bimbing anak belajar...)"
            className="w-full px-4 py-3 text-[15px] leading-relaxed text-[#3B2E26] dark:text-[#F5EDE4] bg-[#FDF7EE] dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] rounded-2xl focus:outline-none focus:bg-white dark:focus:bg-[#1F1914] focus:border-[#EE855E]"
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#6B5A4E] dark:text-[#B8A89A]">
              {mode === 'deep' ? t.researchView.deepHint : t.researchView.searchHint}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <VoiceInputButton
                language={language}
                title="Sebut soalan Tanya AI guna mikrofon"
                onTranscript={(txt) => setQuery((prev) => (prev.trim() ? `${prev.trim()} ${txt}` : txt))}
              />
              <button
                type="submit"
                disabled={submitting || !query.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-full shadow-[0_4px_12px_rgba(238,133,94,0.3)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>Tanya &amp; Selidik Sekarang</span>
              </button>
            </div>
          </div>
        </form>

        <div className="pt-3 border-t border-[#F2E7D8] dark:border-[#3A3027] space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#7A6A5E] dark:text-[#B8A89A]">
            Contoh Soalan Pelbagai Bidang
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {sampleTopics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => setQuery(topic)}
                className="text-start p-3 text-xs sm:text-sm text-[#5A4B40] dark:text-[#D4C5B9] bg-[#FDF7EE] dark:bg-[#1D1712] hover:bg-[#FAD7C7]/45 dark:hover:bg-[#2E241C] border border-[#EFE3D1] dark:border-[#3A3027] rounded-2xl transition-colors leading-relaxed cursor-pointer"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl p-6 shadow-[0_6px_18px_rgba(92,70,50,0.05)] space-y-6 min-h-[340px]">
          {!activeRecord ? (
            <div className="py-16 text-center space-y-2.5">
              <FileSearch className="w-9 h-9 text-[#D6C5B4] mx-auto" />
              <p className="text-base font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                {t.researchView.emptyTitle}
              </p>
              <p className="text-sm text-[#7A6A5E] dark:text-[#B8A89A] max-w-md mx-auto">
                Taip sebarang soalan di atas untuk mendapatkan jawapan lengkap berserta fakta web
                terkini.
              </p>
            </div>
          ) : (
            <>
              <div className="pb-4 border-b border-[#F2E7D8] dark:border-[#3A3027] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#7A6A5E] dark:text-[#B8A89A]">
                  <span>
                    {activeRecord.mode === 'deep'
                      ? t.researchView.deepResearchTab
                      : t.researchView.liveSearchTab}{' '}
                    · <span className="font-mono tabular-nums">{activeRecord.createdAt}</span>
                  </span>
                  <div className="flex items-center gap-2.5">
                    {activeRecord.reportMarkdown && (
                      <button
                        type="button"
                        onClick={handleCopyReport}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-[#FDF7EE] dark:bg-[#2E251D] border border-[#EBDCCB] dark:border-[#3A3027] text-[#5A4B40] dark:text-[#F5EDE4] cursor-pointer"
                      >
                        {copiedReport ? (
                          <Check className="w-3.5 h-3.5 text-[#6FA69A]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedReport ? 'Disalin' : 'Salin Jawapan'}</span>
                      </button>
                    )}
                    <span
                      className={`font-semibold ${
                        activeRecord.status === 'completed'
                          ? 'text-[#4B8275]'
                          : activeRecord.status === 'failed'
                            ? 'text-[#B44A3C]'
                            : 'text-[#EE855E]'
                      }`}
                    >
                      {activeRecord.status === 'completed'
                        ? t.researchView.statusDone
                        : activeRecord.status === 'failed'
                          ? t.researchView.statusFailed
                          : activeRecord.status === 'awaiting_approval'
                            ? t.researchView.statusAwaiting
                            : t.researchView.statusRunning}
                    </span>
                  </div>
                </div>
                <h2 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4] leading-snug">
                  {activeRecord.query}
                </h2>
              </div>

              {activeRecord.error && (
                <div className="p-4 rounded-2xl border border-[#F0C2BA] dark:border-[#6B332C] bg-[#FDF1EE] dark:bg-[#3A1E1B] space-y-2">
                  <p className="text-sm font-bold text-[#8E362C] dark:text-[#F5B0A6]">
                    {t.researchView.statusFailed}
                  </p>
                  <p className="text-sm text-[#9E3F34] dark:text-[#F5B0A6] leading-relaxed">
                    {activeRecord.error}
                  </p>
                  {activeRecord.mode === 'deep' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('search');
                        setQuery(activeRecord.query);
                      }}
                      className="text-sm font-semibold text-[#5B9185] hover:underline cursor-pointer"
                    >
                      {t.researchView.liveSearchTab} →
                    </button>
                  )}
                </div>
              )}

              {activeRecord.steps.length > 0 && (
                <div className="space-y-2.5">
                  <ol className="space-y-2.5 border-t border-[#F2E7D8] dark:border-[#3A3027] pt-3">
                    {activeRecord.steps.map((step) => (
                      <li key={step.id} className="flex items-start gap-2.5 text-sm">
                        {activeRecord.status === 'in_progress' ||
                        activeRecord.status === 'planning' ? (
                          <Loader2 className="w-4 h-4 text-[#EE855E] mt-0.5 shrink-0 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-[#72A699] mt-0.5 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <span className="font-semibold text-[#3B2E26] dark:text-[#F5EDE4]">
                            {step.label}
                          </span>
                          {step.detail && (
                            <p className="text-[#7A6A5E] dark:text-[#B8A89A] mt-0.5 leading-relaxed break-words">
                              {step.detail}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {activeRecord.status === 'awaiting_approval' && activeRecord.planText && (
                <div className="p-5 rounded-2xl border border-[#CEE0C6] dark:border-[#2E4636] bg-[#DFEAD9]/60 dark:bg-[#1E2B22] space-y-4">
                  <p className="text-sm font-bold text-[#35523A] dark:text-[#B4DFB9]">
                    {t.researchView.statusAwaiting}
                  </p>
                  <StructuredAiCard markdown={activeRecord.planText} />
                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <input
                      type="text"
                      value={planFeedback}
                      onChange={(e) => setPlanFeedback(e.target.value)}
                      placeholder="Ubah suai skop pelan penyelidikan..."
                      className="flex-1 min-w-0 px-4 py-2.5 text-sm text-[#3B2E26] dark:text-[#F5EDE4] bg-white dark:bg-[#1A1511] border border-[#C6D9BE] dark:border-[#3A4D3E] rounded-full focus:outline-none focus:border-[#6FA69A]"
                    />
                    <button
                      type="button"
                      onClick={() => handleContinuePlan(false)}
                      disabled={submitting || !planFeedback.trim()}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#3B2E26] bg-white border border-[#C6D9BE] hover:bg-[#F5F9F3] rounded-full whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-4 h-4" />
                      <span>{t.dynamic.edit}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleContinuePlan(true)}
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-full whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      <Play className="w-4 h-4" />
                      <span>{t.researchView.startBtn}</span>
                    </button>
                  </div>
                </div>
              )}

              {activeRecord.reportMarkdown && (
                <div className="pt-4 border-t border-[#F2E7D8] dark:border-[#3A3027]">
                  <StructuredAiCard markdown={activeRecord.reportMarkdown} />
                </div>
              )}

              {activeRecord.sources.length > 0 && (
                <div className="pt-4 border-t border-[#F2E7D8] dark:border-[#3A3027] space-y-2.5">
                  <h3 className="text-sm font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-[#6FA69A]" />
                    <span>
                      {t.researchView.sourcesTitle} ({activeRecord.sources.length})
                    </span>
                  </h3>
                  <ul className="divide-y divide-[#F3E9DB] dark:divide-[#352C24]">
                    {activeRecord.sources.map((src) => (
                      <li key={src.url} className="py-2.5 flex items-center justify-between gap-3">
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-[#528578] dark:text-[#8DC4B8] hover:underline truncate flex-1"
                        >
                          {src.title}
                        </a>
                        <ExternalLink className="w-4 h-4 text-[#A89687] shrink-0" />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </section>

        <aside className="lg:col-span-4 bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl p-6 shadow-[0_6px_18px_rgba(92,70,50,0.05)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
              {t.researchView.historyTitle}
            </h2>
            <span className="font-mono tabular-nums text-sm text-[#7A6A5E] dark:text-[#B8A89A]">
              {history.length} {t.researchView.recordsLabel}
            </span>
          </div>

          {history.length === 0 ? (
            <p className="text-sm text-[#7A6A5E] dark:text-[#B8A89A] leading-relaxed">
              {t.researchView.historyEmpty}
            </p>
          ) : (
            <ul className="divide-y divide-[#F3E9DB] dark:divide-[#352C24]">
              {history.map((item) => (
                <li key={item.id} className="py-3 flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveId(item.id)}
                    className="text-start flex-1 min-w-0 cursor-pointer group"
                  >
                    <p
                      className={`text-sm font-semibold line-clamp-2 transition-colors ${
                        item.id === activeId
                          ? 'text-[#D96B43]'
                          : 'text-[#3B2E26] dark:text-[#F5EDE4] group-hover:text-[#EE855E]'
                      }`}
                    >
                      {item.query}
                    </p>
                    <p className="text-xs text-[#7A6A5E] dark:text-[#B8A89A] mt-1 font-mono tabular-nums">
                      {item.createdAt} ·{' '}
                      {item.mode === 'deep'
                        ? t.researchView.deepResearchTab
                        : t.researchView.liveSearchTab}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteRecord(item.id);
                      if (activeId === item.id) {
                        setActiveId(history.find((h) => h.id !== item.id)?.id ?? null);
                      }
                    }}
                    aria-label="Delete research record"
                    className="text-[#CEBEB0] hover:text-[#C45342] p-1 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
