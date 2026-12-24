import { NextRequest, NextResponse } from 'next/server';
import { safeParseResponseJson, safeReadRequestJson } from '@/lib/safeFetch';
import type { CalendarEventItem } from '@/lib/types';

function extractBearerToken(req: NextRequest): string | null {
  const header = req.headers.get('Authorization');
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 10 ? token : null;
}

function formatTimeHHMM(iso?: string): string {
  if (!iso) return '09:00';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '09:00';
  return dt.toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export async function GET(req: NextRequest) {
  const token = extractBearerToken(req);
  if (!token) {
    return NextResponse.json(
      { error: 'Sila log masuk dengan Google untuk menyegerakkan Google Calendar.' },
      { status: 401 }
    );
  }

  try {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    const url = new URL('https://www.googleapis.com/calendar/v3/calendars/primary/events');
    url.searchParams.set('timeMin', startOfDay.toISOString());
    url.searchParams.set('timeMax', endOfDay.toISOString());
    url.searchParams.set('singleEvents', 'true');
    url.searchParams.set('orderBy', 'startTime');
    url.searchParams.set('maxResults', '20');

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });

    if (res.status === 401) {
      return NextResponse.json(
        { error: 'Sesi Google Calendar tamat tempoh. Sila log masuk semula dengan Google.' },
        { status: 401 }
      );
    }

    const data = await safeParseResponseJson<{
      error?: { message?: string };
      items?: Array<{
        id?: string;
        summary?: string;
        start?: { dateTime?: string; date?: string };
        end?: { dateTime?: string; date?: string };
        location?: string;
        htmlLink?: string;
      }>;
    }>(res);
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.error?.message || 'Gagal membaca acara Google Calendar.' },
        { status: res.status }
      );
    }

    const items = Array.isArray(data?.items) ? data.items : [];
    const events: CalendarEventItem[] = items.map(
      (ev: {
        id?: string;
        summary?: string;
        start?: { dateTime?: string; date?: string };
        end?: { dateTime?: string; date?: string };
        location?: string;
        htmlLink?: string;
      }) => ({
        id: ev.id || `gcal-${Math.random().toString(36).slice(2, 8)}`,
        summary: ev.summary || '(Acara Tanpa Tajuk)',
        startTime: ev.start?.dateTime ? formatTimeHHMM(ev.start.dateTime) : '08:00',
        endTime: ev.end?.dateTime ? formatTimeHHMM(ev.end.dateTime) : '09:00',
        location: ev.location,
        htmlLink: ev.htmlLink,
      })
    );

    return NextResponse.json({ events });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Ralat rangkaian semasa menghubungi Google Calendar.',
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const token = extractBearerToken(req);
  if (!token) {
    return NextResponse.json(
      { error: 'Sila log masuk dengan Google untuk mengeksport acara ke Google Calendar.' },
      { status: 401 }
    );
  }

  try {
    const body = await safeReadRequestJson<{
      events?: Array<{ title?: unknown; time?: unknown; endTime?: unknown; notes?: unknown }>;
    }>(req);
    if (!body) {
      return NextResponse.json({ error: 'Format data acara tidak sah.' }, { status: 400 });
    }
    const eventsToCreate = Array.isArray(body?.events) ? body.events.slice(0, 10) : [];
    if (eventsToCreate.length === 0) {
      return NextResponse.json({ error: 'Tiada acara dipilih untuk dieksport.' }, { status: 400 });
    }

    const todayStr = new Date().toLocaleDateString('en-CA', {
      timeZone: 'Asia/Kuala_Lumpur',
    });

    const created: { title: string; htmlLink?: string }[] = [];
    for (const item of eventsToCreate) {
      const title = typeof item?.title === 'string' ? item.title.trim().slice(0, 140) : '';
      const time = typeof item?.time === 'string' ? item.time : '09:00';
      const endTime = typeof item?.endTime === 'string' ? item.endTime : '10:00';
      const notes = typeof item?.notes === 'string' ? item.notes.slice(0, 300) : '';
      if (!title) continue;

      const res = await fetch(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            summary: `[MorningGlow] ${title}`,
            description: notes || 'Disegerakkan dari MorningGlow — Pembantu Pagi AI.',
            start: {
              dateTime: `${todayStr}T${time}:00+08:00`,
              timeZone: 'Asia/Kuala_Lumpur',
            },
            end: {
              dateTime: `${todayStr}T${endTime}:00+08:00`,
              timeZone: 'Asia/Kuala_Lumpur',
            },
          }),
          signal: AbortSignal.timeout(10000),
        }
      );

      if (res.status === 401) {
        return NextResponse.json(
          { error: 'Sesi Google Calendar tamat tempoh. Sila log masuk semula dengan Google.' },
          { status: 401 }
        );
      }

      if (res.ok) {
        const out = await safeParseResponseJson<{ htmlLink?: string }>(res);
        created.push({ title, htmlLink: out?.htmlLink });
      }
    }

    return NextResponse.json({ createdCount: created.length, created });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Ralat rangkaian semasa mengeksport ke Google Calendar.',
      },
      { status: 500 }
    );
  }
}
