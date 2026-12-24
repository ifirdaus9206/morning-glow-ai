/**
 * Client & server safe network helpers:
 * - Enforces request timeouts so stalled upstreams never freeze the UI or server worker.
 * - Parses JSON defensively so HTML gateway errors (502/504/restart) never crash with
 *   "Unexpected token '<'" syntax errors.
 */

export interface SafeFetchResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
  timedOut: boolean;
  networkError: boolean;
}

export async function safeFetchJson<T = Record<string, unknown>>(
  input: string,
  init: RequestInit = {},
  timeoutMs = 20000
): Promise<SafeFetchResult<T>> {
  const controller = new AbortController();
  const externalSignal = init.signal;
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const res = await fetch(input, {
      ...init,
      signal: controller.signal,
    });

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    let parsed: T | null = null;
    if (contentType.includes('application/json')) {
      try {
        parsed = (await res.json()) as T;
      } catch {
        parsed = null;
      }
    } else {
      const rawText = await res.text().catch(() => '');
      if (rawText.trim().startsWith('{') || rawText.trim().startsWith('[')) {
        try {
          parsed = JSON.parse(rawText) as T;
        } catch {
          parsed = null;
        }
      }
    }

    if (!res.ok) {
      const serverMsg =
        parsed &&
        typeof parsed === 'object' &&
        'error' in parsed &&
        typeof (parsed as { error?: unknown }).error === 'string'
          ? (parsed as { error: string }).error
          : null;

      const fallbackMsg =
        res.status >= 500
          ? 'Pelayan sibuk atau sedang dimulakan semula. Sila klik Cuba Semula sebentar lagi.'
          : res.status === 429
            ? 'Terlalu banyak permintaan buat sementara waktu. Sila tunggu sebentar dan cuba semula.'
            : 'Permintaan tidak dapat diselesaikan. Sila cuba semula.';

      return {
        ok: false,
        status: res.status,
        data: parsed,
        error: serverMsg || fallbackMsg,
        timedOut: false,
        networkError: false,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: parsed,
      error: null,
      timedOut: false,
      networkError: false,
    };
  } catch (err) {
    if (timedOut) {
      return {
        ok: false,
        status: 408,
        data: null,
        error: 'Sambungan terlalu lama atau internet perlahan. Sila klik Cuba Semula.',
        timedOut: true,
        networkError: true,
      };
    }
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: 0,
      data: null,
      error: isAbort
        ? 'Permintaan dibatalkan.'
        : 'Tiada sambungan rangkaian atau pelayan tidak dapat dicapai. Sila semak internet anda dan cuba semula.',
      timedOut: false,
      networkError: !isAbort,
    };
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

/**
 * Server-side safe JSON body reader for Next.js API routes.
 * Returns null instead of throwing SyntaxError on malformed/truncated requests.
 */
export async function safeReadRequestJson<T = Record<string, unknown>>(
  req: Request
): Promise<T | null> {
  try {
    const data = (await req.json()) as unknown;
    if (data !== null && typeof data === 'object') {
      return data as T;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Server-side safe response JSON parser for upstream fetches.
 */
export async function safeParseResponseJson<T = unknown>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
