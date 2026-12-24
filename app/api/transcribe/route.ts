import { NextRequest, NextResponse } from 'next/server';
import { formatGeminiError, getGeminiClient } from '@/lib/gemini';
import { getLanguageMeta } from '@/lib/i18n';
import { safeReadRequestJson } from '@/lib/safeFetch';

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/ogg',
  'audio/wav',
  'audio/aac',
  'audio/x-m4a',
]);

const MAX_AUDIO_BASE64_LENGTH = 5_000_000;

export async function POST(req: NextRequest) {
  try {
    const body = await safeReadRequestJson<{
      audioBase64?: unknown;
      mimeType?: unknown;
      language?: unknown;
    }>(req);
    if (!body) {
      return NextResponse.json({ error: 'Format rakaman suara tidak sah.' }, { status: 400 });
    }
    const rawAudioBase64 = typeof body?.audioBase64 === 'string' ? body.audioBase64.trim() : '';
    const rawMime = typeof body?.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : 'audio/webm';
    const baseMime = rawMime.split(';')[0].trim();
    const langMeta = getLanguageMeta(typeof body?.language === 'string' ? body.language : 'ms');

    if (!rawAudioBase64) {
      return NextResponse.json({ error: 'Tiada rakaman suara diterima.' }, { status: 400 });
    }
    if (!ALLOWED_AUDIO_MIMES.has(baseMime)) {
      return NextResponse.json(
        { error: 'Format audio tidak disokong. Sila rakam semula.' },
        { status: 400 }
      );
    }

    const cleanBase64 = rawAudioBase64.replace(/^data:audio\/[a-zA-Z0-9.+-]+;base64,/, '');
    if (cleanBase64.length > MAX_AUDIO_BASE64_LENGTH || !cleanBase64) {
      return NextResponse.json(
        { error: 'Rakaman terlalu panjang. Sila bercakap lebih ringkas.' },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: [
        {
          type: 'text' as const,
          text: `Transcribe the spoken audio accurately into plain text in ${langMeta.aiLanguageName} (or the exact language spoken). Output ONLY the transcribed words with no quotes, markdown, or extra commentary. If silent, output an empty string.`,
        },
        {
          type: 'audio' as const,
          data: cleanBase64,
          mime_type: baseMime,
        },
      ],
      store: false,
    });

    const transcript = (interaction.output_text || '').trim().replace(/^["']|["']$/g, '');
    return NextResponse.json({ transcript });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
