import { NextRequest, NextResponse } from 'next/server';
import {
  formatGeminiError,
  getAudioGeminiClient,
  getGeminiClient,
  selectAutoModel,
} from '@/lib/gemini';
import { getLanguageMeta } from '@/lib/i18n';

export async function POST(req: NextRequest) {
  try {
    let body: Record<string, any>;
    try {
      const parsed = await req.json();
      if (!parsed || typeof parsed !== 'object') {
        return NextResponse.json({ error: 'Format permintaan taklimat audio tidak sah.' }, { status: 400 });
      }
      body = parsed;
    } catch {
      return NextResponse.json({ error: 'Format permintaan taklimat audio tidak sah.' }, { status: 400 });
    }
    const model = selectAutoModel('simple');
    const langMeta = getLanguageMeta(typeof body?.language === 'string' ? body.language : 'ms');
    const userName = typeof body?.userName === 'string' && body.userName.trim() ? body.userName.trim() : '';
    const weather = body?.weather;
    const schedule = Array.isArray(body?.schedule) ? body.schedule : [];
    const selectedDateLabel =
      typeof body?.selectedDateLabel === 'string' ? body.selectedDateLabel.trim() : '';
    const departure = body?.departure;
    const destination =
      typeof departure?.destination === 'string' ? departure.destination.trim() : '';
    const recommendedDeparture =
      typeof body?.recommendedDeparture === 'string' ? body.recommendedDeparture : '';
    const motivation = typeof body?.motivation === 'string' ? body.motivation.trim() : '';

    const pendingTasks = schedule.filter((item: { completed?: boolean }) => !item.completed);
    if (pendingTasks.length === 0 && !destination && !motivation) {
      return NextResponse.json(
        {
          error: selectedDateLabel
            ? `Belum ada butiran diisi untuk tarikh ${selectedDateLabel}. Sila isi jadual atau destinasi anda terlebih dahulu.`
            : 'Belum ada butiran diisi. Sila isi aktiviti atau destinasi anda terlebih dahulu.',
        },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const audioAi = getAudioGeminiClient();

    const topTasks = pendingTasks
      .slice(0, 5)
      .map((item: { time?: string; title?: string }) => `${item.time || ''} ${item.title || ''}`)
      .join(', ');

    const contextLines: string[] = [];
    if (selectedDateLabel) {
      contextLines.push(`- Date: ${selectedDateLabel}`);
    }
    if (weather) {
      contextLines.push(
        `- Weather: ${weather.city}, ${weather.tempC}°C, ${weather.conditionLabel}, rain chance ${weather.rainChance}%`
      );
    }
    if (destination && recommendedDeparture) {
      contextLines.push(
        `- Recommended departure: ${recommendedDeparture} to ${destination} (traffic: ${departure?.traffic || 'normal'})`
      );
    }
    if (topTasks) {
      contextLines.push(`- User-entered activities for this date: ${topTasks}`);
    }
    if (motivation) {
      contextLines.push(`- User goal/motivation: ${motivation}`);
    }

    // Step 1: Craft a natural, warm 35-45 second morning briefing script strictly from user-entered details
    const scriptInteraction = await ai.interactions.create({
      model,
      input: `Write a warm, calm, professional Morning Voice Briefing script strictly in ${langMeta.aiLanguageName} (55 to 85 words, plain spoken text with NO Markdown symbols or emojis)${userName ? ` addressed to ${userName}` : ''}.
STRICT RULE: ONLY mention the user-entered details provided below. Do NOT invent tasks, appointments, or destinations that are not listed below.
Morning context:
${contextLines.join('\n')}

Output only the spoken briefing script in ${langMeta.aiLanguageName}.`,
      store: false,
    });

    const script = (scriptInteraction.output_text || '').trim();
    if (!script) {
      throw new Error('Failed to generate morning briefing script.');
    }

    // Step 2: Generate real WAV audio via gemini-3.8-flash-lite-tts on v1beta audioAi client
    const ttsInteraction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: script,
          annotations: [
            {
              type: 'speech_metadata',
              style: `Warm, calm, encouraging morning assistant speaking naturally in ${langMeta.aiLanguageName}`,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: langMeta.bcp47,
            voice: 'Kore',
          },
        ],
      },
      store: false,
    });

    const audio = ttsInteraction.output_audio;
    if (!audio?.data) {
      throw new Error('TTS audio was not returned by Gemini.');
    }

    return NextResponse.json({
      script,
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      modelUsed: model,
      generatedAt: new Date().toLocaleTimeString(langMeta.bcp47, {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
