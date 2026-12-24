import { GoogleGenAI } from '@google/genai';
import type { AiModelId, ResearchSource, ResearchStepLog } from './types';

export const ALLOWED_AI_MODELS: readonly AiModelId[] = [
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
] as const;

export type AiTaskComplexity = 'simple' | 'complex';

/**
 * Automatic model selection (hidden from end users):
 * - 'simple' (motivasi, waktu bangun, pakaian, sarapan, skrip audio): gemini-3.5-flash-lite
 * - 'complex' (pelarasan jadual, konflik keluarga, trafik live, carian web): gemini-4-hydrogen
 */
export function selectAutoModel(complexity: AiTaskComplexity): AiModelId {
  return complexity === 'complex' ? 'gemini-4-hydrogen' : 'gemini-3.5-flash-lite';
}

export function resolveAiModel(requested?: unknown): AiModelId {
  if (typeof requested === 'string') {
    const trimmed = requested.trim();
    if (trimmed === 'gemini-3.5-flash-lite' || trimmed === 'gemini-4-hydrogen') {
      return trimmed;
    }
  }
  return 'gemini-3.5-flash-lite';
}

let sharedAiClient: GoogleGenAI | null = null;
let sharedAudioAiClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY tidak ditemui pada pelayan. Sila tetapkan kunci API dalam Settings > Secrets.'
    );
  }
  if (!sharedAiClient) {
    sharedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedAiClient;
}

// Dedicated v1beta client for TTS (gemini-3.8-flash-lite-tts)
export function getAudioGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY tidak ditemui pada pelayan. Sila tetapkan kunci API dalam Settings > Secrets.'
    );
  }
  if (!sharedAudioAiClient) {
    sharedAudioAiClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedAudioAiClient;
}

interface RawContentPart {
  type?: string;
  text?: string;
}

interface RawSearchResultItem {
  title?: string;
  url?: string;
  uri?: string;
}

interface RawStep {
  type?: string;
  id?: string;
  content?: RawContentPart[];
  summary?: RawContentPart[];
  arguments?: Record<string, unknown>;
  queries?: string[];
  query?: string;
  result?: unknown;
  results?: RawSearchResultItem[];
  url?: string;
}

export interface ExtractedInteractionData {
  fullText: string;
  steps: ResearchStepLog[];
  sources: ResearchSource[];
}

export function extractInteractionSteps(rawSteps: unknown): ExtractedInteractionData {
  const list = Array.isArray(rawSteps) ? (rawSteps as RawStep[]) : [];
  let fullText = '';
  const steps: ResearchStepLog[] = [];
  const sourceMap = new Map<string, ResearchSource>();

  list.forEach((step, idx) => {
    const stepId = step.id || `step-${idx}`;

    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (const part of step.content) {
        if (part.type === 'text' && typeof part.text === 'string') {
          fullText += part.text;
        }
      }
      steps.push({
        id: stepId,
        type: 'output',
        label: 'Menyusun dapatan & laporan',
      });
    } else if (step.type === 'thought') {
      const thoughtText = Array.isArray(step.summary)
        ? step.summary
            .filter((c) => c.type === 'text' && typeof c.text === 'string')
            .map((c) => c.text)
            .join(' ')
            .trim()
        : '';
      if (thoughtText) {
        steps.push({
          id: stepId,
          type: 'thought',
          label: 'Analisis & perancangan penyelidikan',
          detail: thoughtText,
        });
      }
    } else if (step.type === 'google_search_call') {
      const queries = Array.isArray(step.queries)
        ? step.queries
        : Array.isArray(step.arguments?.queries)
          ? (step.arguments?.queries as string[])
          : typeof step.query === 'string'
            ? [step.query]
            : typeof step.arguments?.query === 'string'
              ? [step.arguments.query as string]
              : [];
      steps.push({
        id: stepId,
        type: 'search',
        label: 'Carian Google Web',
        detail: queries.length > 0 ? queries.join(' · ') : 'Mencari sumber web terkini',
      });
    } else if (step.type === 'google_search_result') {
      const candidates = [
        ...(Array.isArray(step.results) ? step.results : []),
        ...(Array.isArray(step.result) ? (step.result as RawSearchResultItem[]) : []),
      ];
      for (const item of candidates) {
        const href = item?.url || item?.uri;
        if (href && typeof href === 'string' && href.startsWith('http')) {
          try {
            sourceMap.set(href, {
              title: item.title || new URL(href).hostname,
              url: href,
            });
          } catch {
            // ignore malformed URL
          }
        }
      }
    } else if (step.type === 'url_context_call') {
      const targetUrl =
        typeof step.url === 'string'
          ? step.url
          : typeof step.arguments?.url === 'string'
            ? (step.arguments.url as string)
            : undefined;
      steps.push({
        id: stepId,
        type: 'url',
        label: 'Membaca halaman rujukan',
        detail: targetUrl || 'Menilai kandungan halaman web',
      });
      if (targetUrl && targetUrl.startsWith('http')) {
        try {
          sourceMap.set(targetUrl, {
            title: new URL(targetUrl).hostname,
            url: targetUrl,
          });
        } catch {
          // ignore malformed URL
        }
      }
    }
  });

  const mdLinkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let match: RegExpExecArray | null;
  while ((match = mdLinkRegex.exec(fullText)) !== null) {
    const [, title, url] = match;
    if (!sourceMap.has(url)) {
      sourceMap.set(url, { title: title.trim() || url, url });
    }
  }

  return {
    fullText: fullText.trim(),
    steps,
    sources: Array.from(sourceMap.values()).slice(0, 12),
  };
}

export function formatGeminiError(err: unknown): { message: string; status: number } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('403') || lower.includes('permission_denied')) {
    return {
      status: 403,
      message:
        'Akses API ditolak (403). Sila semak atau kemas kini kunci API anda di panel Settings > Secrets.',
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Permintaan AI terlalu tinggi buat sementara waktu. Sila tunggu beberapa saat dan cuba semula.',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('api key not valid')) {
    return {
      status: 400,
      message:
        'Kunci API tidak sah. Sila pastikan GEMINI_API_KEY dikonfigurasi dengan betul di panel Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: raw || 'Ralat tidak dijangka berlaku semasa menghubungi pelayan AI.',
  };
}
