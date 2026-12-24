import { NextRequest, NextResponse } from 'next/server';
import {
  extractInteractionSteps,
  formatGeminiError,
  getGeminiClient,
  selectAutoModel,
} from '@/lib/gemini';
import { getLanguageMeta } from '@/lib/i18n';
import { safeReadRequestJson } from '@/lib/safeFetch';

export async function POST(req: NextRequest) {
  try {
    const body = await safeReadRequestJson<{
      query?: unknown;
      mode?: unknown;
      style?: unknown;
      collaborative?: unknown;
      language?: unknown;
      previousInteractionId?: unknown;
    }>(req);
    if (!body) {
      return NextResponse.json(
        { error: 'Format permintaan penyelidikan tidak sah.' },
        { status: 400 }
      );
    }
    const query = typeof body?.query === 'string' ? body.query.trim() : '';
    const mode = body?.mode === 'deep' ? 'deep' : 'search';
    const style =
      body?.style === 'ringkas' || body?.style === 'tindakan' ? body.style : 'mendalam';
    const collaborative = Boolean(body?.collaborative);
    const langMeta = getLanguageMeta(typeof body?.language === 'string' ? body.language : 'ms');
    const model = selectAutoModel('complex');
    const previousInteractionId =
      typeof body?.previousInteractionId === 'string' && body.previousInteractionId.trim()
        ? body.previousInteractionId.trim()
        : undefined;

    if (!query) {
      return NextResponse.json(
        { error: 'Sila masukkan soalan atau topik penyelidikan terlebih dahulu.' },
        { status: 400 }
      );
    }

    const styleInstruction =
      style === 'ringkas'
        ? 'Format jawapan secara PADAT & PANTAS: guna tajuk pendek (##) untuk setiap bahagian, mulakan dengan Jawapan Terus (2 ayat pendek), diikuti 4-5 poin ringkas (-) yang padat dan mudah diimbas.'
        : style === 'tindakan'
          ? 'Format jawapan sebagai PELAN TINDAKAN LANGKAH DEMI LANGKAH: guna tajuk pendek (##), senaraikan langkah praktikal bernombor (1., 2., 3.), anggaran kos/masa jika berkaitan, dan senarai semak ringkas.'
          : 'Format laporan secara KEMAS & BERSTRUKTUR: guna tajuk pendek (##) bagi 3 bahagian sahaja: 1) Ringkasan Terus, 2) Fakta & Penemuan Utama (poin pendek), 3) Cadangan Praktikal (langkah bernombor ringkas). Elakkan perenggan terlalu panjang.';

    const openTopicGuardrail = `You are an open-domain AI Research & Knowledge Assistant inside MorningGlow. You answer ANY safe question the user asks across EVERY topic — science, technology, business, finance, health & nutrition, parenting, education, travel, cooking, home repair, legal/policy facts, history, productivity, or daily life. Never restrict answers to morning routines.`;

    const ai = getGeminiClient();

    if (mode === 'deep') {
      const promptInput = previousInteractionId
        ? query
        : `${openTopicGuardrail}\n\nConduct thorough web-grounded deep research strictly in ${langMeta.aiLanguageName} (include credible source citations and web links) on this exact user question:\n\n"${query}"\n\n${styleInstruction}`;

      const interaction = await ai.interactions.create({
        agent: 'deep-research-preview-04-2026',
        input: promptInput,
        background: true,
        ...(previousInteractionId ? { previous_interaction_id: previousInteractionId } : {}),
        agent_config: {
          type: 'deep-research',
          thinking_summaries: 'auto',
          collaborative_planning: collaborative,
        },
      });

      return NextResponse.json({
        mode: 'deep',
        interactionId: interaction.id,
        status: interaction.status || 'in_progress',
        collaborative,
      });
    }

    const interaction = await ai.interactions.create({
      model,
      input: `${openTopicGuardrail}\n\nRun a live web search and directly answer the user's question strictly in ${langMeta.aiLanguageName}:\n\n"${query}"\n\n${styleInstruction}\n\nUse clean Markdown formatting and cite discovered web links clearly.`,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const extracted = extractInteractionSteps(
      (interaction as unknown as { steps?: unknown }).steps
    );
    const reportMarkdown = extracted.fullText || interaction.output_text || '';

    return NextResponse.json({
      mode: 'search',
      modelUsed: model,
      interactionId: interaction.id,
      status: 'completed',
      steps:
        extracted.steps.length > 0
          ? extracted.steps
          : [
              {
                id: 'search-complete',
                type: 'search',
                label: 'Carian Google Web langsung selesai',
                detail: query,
              },
              {
                id: 'report-complete',
                type: 'output',
                label: 'Jawapan & laporan penyelidikan siap disusun',
              },
            ],
      reportMarkdown,
      sources: extracted.sources,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
