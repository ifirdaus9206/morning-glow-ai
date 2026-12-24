import { NextRequest, NextResponse } from 'next/server';
import {
  extractInteractionSteps,
  formatGeminiError,
  getGeminiClient,
} from '@/lib/gemini';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id || id.length > 200) {
      return NextResponse.json(
        { error: 'ID interaksi penyelidikan tidak sah.' },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const result = await ai.interactions.get(id);
    const extracted = extractInteractionSteps(
      (result as unknown as { steps?: unknown }).steps
    );
    const rawError = (result as unknown as { error?: unknown }).error;
    const errorText =
      typeof rawError === 'string'
        ? rawError
        : rawError && typeof rawError === 'object' && 'message' in rawError
          ? String((rawError as { message?: unknown }).message)
          : undefined;

    return NextResponse.json({
      interactionId: result.id,
      status: result.status,
      steps: extracted.steps,
      reportMarkdown: extracted.fullText || result.output_text || '',
      sources: extracted.sources,
      error: errorText,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
