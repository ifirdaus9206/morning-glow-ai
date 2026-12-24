import { NextRequest, NextResponse } from 'next/server';
import { formatGeminiError, getGeminiClient, selectAutoModel } from '@/lib/gemini';
import { getLanguageMeta } from '@/lib/i18n';

const COMPLEX_ACTIONS = new Set([
  'replan_schedule',
  'family_resolve',
  'analyze_ingredients_photo',
  'voice_add_activity',
]);

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BASE64_LENGTH = 6_000_000; // ~4.5MB decoded binary limit

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/ogg',
  'audio/wav',
  'audio/aac',
  'audio/x-m4a',
]);
const MAX_AUDIO_BASE64_LENGTH = 6_000_000; // ~4.5MB decoded audio limit

const VALID_PRIORITIES = new Set(['utama', 'biasa']);
const VALID_ENERGIES = new Set(['rendah', 'sederhana', 'tinggi']);
const VALID_CATEGORIES = new Set(['rutin', 'kerja', 'rehat', 'keluarga', 'perjalanan']);
const HHMM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

function sanitizeHHMM(val: unknown, fallback: string): string {
  if (typeof val === 'string' && HHMM_REGEX.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

export async function POST(req: NextRequest) {
  try {
    let body: Record<string, any>;
    try {
      const parsed = await req.json();
      if (!parsed || typeof parsed !== 'object') {
        return NextResponse.json({ error: 'Format permintaan AI tidak sah.' }, { status: 400 });
      }
      body = parsed;
    } catch {
      return NextResponse.json({ error: 'Format permintaan AI tidak sah.' }, { status: 400 });
    }
    const action = typeof body?.action === 'string' ? body.action : '';
    const langMeta = getLanguageMeta(typeof body?.language === 'string' ? body.language : 'ms');
    const langName = langMeta.aiLanguageName;
    const model = selectAutoModel(COMPLEX_ACTIONS.has(action) ? 'complex' : 'simple');

    if (!action) {
      return NextResponse.json(
        { error: 'AI action is missing.' },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();

    if (action === 'replan_schedule') {
      const { schedule, changeRequest, energy, weather, liveTraffic } = body;
      const trafficContext = liveTraffic
        ? `Live traffic: ${liveTraffic.originLabel} -> ${liveTraffic.destinationLabel}, duration ${liveTraffic.liveDurationMin} min (delay +${liveTraffic.delayMinutes} min, level ${liveTraffic.trafficLevel}), recommended departure ${liveTraffic.recommendedDeparture}. Summary: ${liveTraffic.trafficSummary}`
        : 'No specific live traffic data.';

      const prompt = `You are a practical, precise AI Morning Assistant (MorningGlow).
CRITICAL LANGUAGE RULE: Write ALL human-readable fields ("summary", activity "title", and "notes") strictly in ${langName}. Keep JSON enum fields strictly as specified in the schema ("rutin"|"kerja"|"rehat"|"keluarga"|"perjalanan", "utama"|"biasa", "rendah"|"sederhana"|"tinggi").

Current user schedule:
${JSON.stringify(schedule, null, 2)}

User energy profile:
- Morning: ${energy?.pagi ?? 'tinggi'}
- Midday: ${energy?.tengahHari ?? 'sederhana'}
- Afternoon: ${energy?.petang ?? 'rendah'}

Current weather: ${weather ? `${weather.city}, ${weather.tempC}°C, ${weather.conditionLabel}, rain chance ${weather.rainChance}%` : 'Not available'}
${trafficContext}

User activity change / dynamic schedule instruction:
"${changeRequest || 'Automatically reorganize the schedule by priority, current traffic, and daily energy profile without time overlaps.'}"

Reorganize the daily schedule in chronological 24-hour format (HH:MM) with ZERO overlapping active tasks.
- If the user asks to add, delay, shorten, move, or remove an activity, apply that change and cascade all affected tasks smoothly.
- Place high-priority ('utama') and high-energy ('tinggi') tasks during the user's highest-energy windows.
- If live departure time is provided, ensure prep/travel finishes cleanly before departure.
- Preserve completed: true tasks unless the user explicitly asks to remove them.
- Return a concise, helpful change summary in ${langName}.`;

      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              schedule: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    time: { type: 'string' },
                    endTime: { type: 'string' },
                    title: { type: 'string' },
                    category: {
                      type: 'string',
                      enum: ['rutin', 'kerja', 'rehat', 'keluarga', 'perjalanan'],
                    },
                    priority: { type: 'string', enum: ['utama', 'biasa'] },
                    energyRequired: {
                      type: 'string',
                      enum: ['rendah', 'sederhana', 'tinggi'],
                    },
                    completed: { type: 'boolean' },
                    needsTravel: { type: 'boolean' },
                    notes: { type: 'string' },
                  },
                  required: [
                    'id',
                    'time',
                    'endTime',
                    'title',
                    'category',
                    'priority',
                    'energyRequired',
                    'completed',
                  ],
                },
              },
            },
            required: ['summary', 'schedule'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      return NextResponse.json({ ...parsed, modelUsed: model });
    }

    if (action === 'outfit') {
      const { weather, activity, previousTop } = body;
      const avoidNote =
        typeof previousTop === 'string' && previousTop.trim()
          ? `\nIMPORTANT: Do NOT repeat the previous top ("${previousTop.trim()}"). Suggest a genuinely DIFFERENT style, color, and pairing.`
          : '';
      const prompt = `Suggest a practical, stylish daily outfit tailored to the user's real location and weather.
CRITICAL LANGUAGE RULE: Write ALL response fields strictly in ${langName}.
Weather context:
- Location: ${weather?.city ?? 'Current City'}
- Temp: ${weather?.tempC ?? 29}°C (feels like ${weather?.feelsLikeC ?? 32}°C)
- Condition: ${weather?.conditionLabel ?? 'Partly Cloudy'}
- Humidity: ${weather?.humidity ?? 75}%
- Rain chance: ${weather?.rainChance ?? 30}%
Selected activity: "${activity || 'Pejabat / Smart Casual'}"

Ensure the top, bottom, footwear, and accessories genuinely match the selected activity "${activity || 'Pejabat / Smart Casual'}" and local weather conditions.${avoidNote}

Return specific recommendations for top, bottom, footwear, accessories (array), reason, and fabricTip — all in ${langName}.`;

      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              top: { type: 'string' },
              bottom: { type: 'string' },
              footwear: { type: 'string' },
              accessories: { type: 'array', items: { type: 'string' } },
              reason: { type: 'string' },
              fabricTip: { type: 'string' },
            },
            required: ['top', 'bottom', 'footwear', 'accessories', 'reason', 'fabricTip'],
          },
        },
        store: false,
      });

      return NextResponse.json({
        ...JSON.parse(interaction.output_text || '{}'),
        modelUsed: model,
      });
    }

    if (action === 'breakfast') {
      const { budgetRM, ingredients, style, previousNames } = body;
      const safeBudget =
        typeof budgetRM === 'number' && Number.isFinite(budgetRM) && budgetRM > 0 ? budgetRM : 10;
      const avoidNames =
        Array.isArray(previousNames) && previousNames.length > 0
          ? `\nIMPORTANT: Do NOT repeat previous meal names (${previousNames.join(', ')}). Suggest 3 fresh, different options.`
          : '';
      const prompt = `Suggest 3 realistic, delicious morning breakfast ideas.
CRITICAL LANGUAGE RULE: Write ALL response fields strictly in ${langName}.
Maximum budget number: ${safeBudget}
Available ingredients: ${ingredients?.trim() || 'Flexible common everyday ingredients'}
Selected breakfast style: "${style || 'Cepat & Tinggi Protein (<15 min)'}"

Ensure all 3 options strictly match the chosen style "${style || 'Cepat & Tinggi Protein (<15 min)'}" and stay within budget <= ${safeBudget}.${avoidNames}

Each option must include estimatedCostRM (number), prepMinutes (number), caloriesApprox (string), ingredientsUsed (array of strings), and quickSteps (concise string) in ${langName}.`;

      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              options: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    estimatedCostRM: { type: 'number' },
                    prepMinutes: { type: 'number' },
                    caloriesApprox: { type: 'string' },
                    ingredientsUsed: { type: 'array', items: { type: 'string' } },
                    quickSteps: { type: 'string' },
                  },
                  required: [
                    'name',
                    'estimatedCostRM',
                    'prepMinutes',
                    'caloriesApprox',
                    'ingredientsUsed',
                    'quickSteps',
                  ],
                },
              },
            },
            required: ['options'],
          },
        },
        store: false,
      });

      return NextResponse.json({
        ...JSON.parse(interaction.output_text || '{}'),
        modelUsed: model,
      });
    }

    if (action === 'analyze_ingredients_photo') {
      const rawBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      const rawMime = typeof body?.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      const budgetRM = body?.budgetRM;
      const style = typeof body?.style === 'string' ? body.style.slice(0, 100) : '';
      const extraIngredients =
        typeof body?.extraIngredients === 'string' ? body.extraIngredients.slice(0, 200) : '';

      if (!rawBase64 || !ALLOWED_IMAGE_MIMES.has(rawMime)) {
        return NextResponse.json(
          { error: 'Sila muat naik gambar bahan masakan dalam format JPG, PNG atau WebP.' },
          { status: 400 }
        );
      }

      const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
      if (
        cleanBase64.length === 0 ||
        cleanBase64.length > MAX_IMAGE_BASE64_LENGTH ||
        !/^[A-Za-z0-9+/=\s]+$/.test(cleanBase64)
      ) {
        return NextResponse.json(
          { error: 'Saiz atau format gambar terlalu besar / tidak sah. Sila cuba gambar lain.' },
          { status: 400 }
        );
      }

      const safeBudget =
        typeof budgetRM === 'number' && Number.isFinite(budgetRM) && budgetRM > 0 ? budgetRM : 15;

      const prompt = `You are an expert culinary AI Breakfast Planner analyzing a real photo of kitchen cooking ingredients taken by the user.
CRITICAL LANGUAGE RULE: Write ALL human-readable fields ("detectedIngredients", "analysisSummary", and every menu "name", "ingredientsUsed", "quickSteps", "caloriesApprox") strictly in ${langName}.

Step 1: Carefully inspect the photo and identify EVERY distinct cooking/food ingredient clearly visible in the photo (for example, if the user shows 5 ingredients, list all 5 accurately). Do NOT invent ingredients that are not visible in the photo.
Step 2: Provide a concise, helpful 1–2 sentence "analysisSummary" in ${langName} explaining what ingredients you identified (mentioning the exact count) and what delicious breakfast meals the user can cook right now using those ingredients.
Step 3: Suggest exactly 3 realistic, delicious, easy morning breakfast dishes the user can cook SPECIFICALLY using the detected ingredients from the photo (plus basic everyday pantry staples like salt, cooking oil, pepper, or water).
${extraIngredients ? `Additional ingredients typed by user: ${extraIngredients}` : ''}
${style ? `Preferred breakfast style context: ${style}` : ''}
Maximum estimated cost guideline: <= ${safeBudget}.

Return valid JSON matching the exact schema.`;

      const interaction = await ai.interactions.create({
        model,
        input: [
          {
            type: 'image',
            mime_type: rawMime,
            data: cleanBase64,
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              detectedIngredients: {
                type: 'array',
                items: { type: 'string' },
              },
              analysisSummary: { type: 'string' },
              options: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    estimatedCostRM: { type: 'number' },
                    prepMinutes: { type: 'number' },
                    caloriesApprox: { type: 'string' },
                    ingredientsUsed: { type: 'array', items: { type: 'string' } },
                    quickSteps: { type: 'string' },
                  },
                  required: [
                    'name',
                    'estimatedCostRM',
                    'prepMinutes',
                    'caloriesApprox',
                    'ingredientsUsed',
                    'quickSteps',
                  ],
                },
              },
            },
            required: ['detectedIngredients', 'analysisSummary', 'options'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || '{}') as {
        detectedIngredients?: string[];
        analysisSummary?: string;
        options?: unknown[];
      };
      const detected = Array.isArray(parsed.detectedIngredients)
        ? parsed.detectedIngredients.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : [];

      return NextResponse.json({
        detectedIngredients: detected,
        ingredientCount: detected.length,
        analysisSummary: parsed.analysisSummary || '',
        options: Array.isArray(parsed.options) ? parsed.options : [],
        analyzedAt: new Date().toLocaleTimeString(langMeta.bcp47, {
          hour: '2-digit',
          minute: '2-digit',
        }),
        modelUsed: model,
      });
    }

    if (action === 'motivation') {
      const { goal, topTasks } = body;
      const prompt = `Create a genuine, calm, practical morning motivation message (avoid clichés).
CRITICAL LANGUAGE RULE: Write ALL response fields strictly in ${langName}.
User goal: "${goal || 'Complete key priorities calmly and with focus'}"
Top priorities today: ${Array.isArray(topTasks) && topTasks.length > 0 ? topTasks.join(', ') : 'Main daily tasks'}

Provide 1 short motivating message (max 2 sentences) and 1 concrete starter action (focusAction, 1 sentence) in ${langName}.`;

      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              message: { type: 'string' },
              focusAction: { type: 'string' },
            },
            required: ['message', 'focusAction'],
          },
        },
        store: false,
      });

      return NextResponse.json({
        ...JSON.parse(interaction.output_text || '{}'),
        modelUsed: model,
      });
    }

    if (action === 'wakeup') {
      const { bedTime, firstCommitment, energyPagi } = body;
      const prompt = `You are a Smart Wake-Up Planner.
CRITICAL LANGUAGE RULE: Write wakeAdvice and cycles strictly in ${langName}.
User bedtime: ${bedTime || '23:00'}
First morning commitment: ${firstCommitment || '08:00'}
Typical morning energy: ${energyPagi || 'sederhana'}

Use 90-minute sleep cycle science (4 to 6 cycles + ~15 min fall-asleep buffer) plus morning prep buffer before the first commitment.
Return recommendedWake (HH:MM format), cycles, and practical 2-sentence wakeAdvice in ${langName}.`;

      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              recommendedWake: { type: 'string' },
              cycles: { type: 'string' },
              wakeAdvice: { type: 'string' },
            },
            required: ['recommendedWake', 'cycles', 'wakeAdvice'],
          },
        },
        store: false,
      });

      return NextResponse.json({
        ...JSON.parse(interaction.output_text || '{}'),
        modelUsed: model,
      });
    }

    if (action === 'family_resolve') {
      const { familyTasks } = body;
      const prompt = `You are a Morning Family Coordinator.
CRITICAL LANGUAGE RULE: Write "summary" strictly in ${langName}. Keep "resource" enum values strictly as 'bilik_air' | 'dapur' | 'kenderaan' | 'umum'.
Current household morning tasks (may contain shared resource overlaps):
${JSON.stringify(familyTasks, null, 2)}

Adjust time and endTime (HH:MM) so there are ZERO overlapping usages of the same shared resource ('bilik_air', 'dapur', 'kenderaan'). Return a concise summary in ${langName} and the updated familyTasks list.`;

      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              familyTasks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    memberName: { type: 'string' },
                    role: { type: 'string' },
                    time: { type: 'string' },
                    endTime: { type: 'string' },
                    task: { type: 'string' },
                    resource: {
                      type: 'string',
                      enum: ['bilik_air', 'dapur', 'kenderaan', 'umum'],
                    },
                    done: { type: 'boolean' },
                  },
                  required: [
                    'id',
                    'memberName',
                    'role',
                    'time',
                    'endTime',
                    'task',
                    'resource',
                    'done',
                  ],
                },
              },
            },
            required: ['summary', 'familyTasks'],
          },
        },
        store: false,
      });

      return NextResponse.json({
        ...JSON.parse(interaction.output_text || '{}'),
        modelUsed: model,
      });
    }

    if (action === 'analyze_activity_meta') {
      const rawTitle = typeof body?.title === 'string' ? body.title.trim().slice(0, 200) : '';
      if (rawTitle.length < 2) {
        return NextResponse.json(
          { error: 'Nama aktiviti terlalu pendek untuk dianalisis.' },
          { status: 400 }
        );
      }

      const prompt = `You are a fast, smart productivity classifier for a morning schedule planner.
Analyze this activity title written by the user: "${rawTitle}"
Optional start time context: ${typeof body?.time === 'string' ? body.time : 'not specified'}.

Classify:
1. "priority":
   - "utama" for high-impact, deadline-driven, work meetings, client presentations, deep focus work, school drop-off, medical/urgent errands, exams, or important family commitments.
   - "biasa" for routine chores, light admin, casual breaks, general errands, or optional personal tasks.
2. "energyRequired":
   - "tinggi" for deep thinking, presentations, coding, writing reports, intense exercise, negotiations, or complex problem-solving.
   - "sederhana" for normal meetings, emails, errands, driving, cooking, or moderate tasks.
   - "rendah" for light breaks, stretching, drinking water, quick check-ins, passive reading, or simple routine steps.
3. "category": one of "rutin" | "kerja" | "rehat" | "keluarga" | "perjalanan".
4. "reason": a very short 6–12 word explanation strictly in ${langName}.

Return strict JSON matching the schema.`;

      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              priority: { type: 'string', enum: ['utama', 'biasa'] },
              energyRequired: { type: 'string', enum: ['rendah', 'sederhana', 'tinggi'] },
              category: {
                type: 'string',
                enum: ['rutin', 'kerja', 'rehat', 'keluarga', 'perjalanan'],
              },
              reason: { type: 'string' },
            },
            required: ['priority', 'energyRequired', 'category', 'reason'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || '{}') as Record<string, unknown>;
      return NextResponse.json({
        priority: VALID_PRIORITIES.has(String(parsed.priority)) ? parsed.priority : 'biasa',
        energyRequired: VALID_ENERGIES.has(String(parsed.energyRequired))
          ? parsed.energyRequired
          : 'sederhana',
        category: VALID_CATEGORIES.has(String(parsed.category)) ? parsed.category : 'kerja',
        reason: typeof parsed.reason === 'string' ? parsed.reason.trim().slice(0, 140) : '',
        modelUsed: model,
      });
    }

    if (action === 'voice_add_activity') {
      const rawAudioBase64 = typeof body?.audioBase64 === 'string' ? body.audioBase64.trim() : '';
      const rawAudioMime =
        typeof body?.mimeType === 'string'
          ? body.mimeType.split(';')[0].trim().toLowerCase()
          : '';
      const transcriptText =
        typeof body?.transcriptText === 'string' ? body.transcriptText.trim().slice(0, 1000) : '';
      const currentTime = sanitizeHHMM(body?.currentTime, '08:00');
      const todayDate =
        typeof body?.todayDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.todayDate.trim())
          ? body.todayDate.trim()
          : new Date().toISOString().slice(0, 10);
      const selectedDate =
        typeof body?.selectedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.selectedDate.trim())
          ? body.selectedDate.trim()
          : todayDate;
      const existingSchedule = Array.isArray(body?.existingSchedule)
        ? body.existingSchedule.slice(0, 20)
        : [];

      const hasAudio = rawAudioBase64.length > 0;
      if (!hasAudio && !transcriptText) {
        return NextResponse.json(
          { error: 'Tiada rakaman suara atau teks percakapan diterima.' },
          { status: 400 }
        );
      }

      let cleanAudioBase64 = '';
      if (hasAudio) {
        if (!ALLOWED_AUDIO_MIMES.has(rawAudioMime)) {
          return NextResponse.json(
            { error: 'Format audio tidak disokong. Sila cuba rakam semula.' },
            { status: 400 }
          );
        }
        cleanAudioBase64 = rawAudioBase64.replace(/^data:audio\/[a-zA-Z0-9.+-]+;base64,/, '');
        if (
          cleanAudioBase64.length === 0 ||
          cleanAudioBase64.length > MAX_AUDIO_BASE64_LENGTH ||
          !/^[A-Za-z0-9+/=\s]+$/.test(cleanAudioBase64)
        ) {
          return NextResponse.json(
            { error: 'Saiz audio terlalu besar atau tidak sah. Sila rekod arahan yang lebih ringkas.' },
            { status: 400 }
          );
        }
      }

      const scheduleContext =
        existingSchedule.length > 0
          ? JSON.stringify(
              existingSchedule.map((item: Record<string, unknown>) => ({
                time: item.time,
                endTime: item.endTime,
                title: item.title,
              }))
            )
          : '[]';

      const prompt = `You are MorningGlow Voice Schedule Assistant.
CRITICAL LANGUAGE RULE: Write "transcript", "summary", and each activity "title" and "notes" strictly in ${langName} (matching the user's spoken language if clear, or ${langName}). Keep enum fields strictly as schema enums:
- priority: "utama" | "biasa"
- energyRequired: "rendah" | "sederhana" | "tinggi"
- category: "rutin" | "kerja" | "rehat" | "keluarga" | "perjalanan"

Current local time: ${currentTime}.
Today's date: ${todayDate}. Selected calendar date: ${selectedDate}.
Existing schedule for selected date: ${scheduleContext}
${transcriptText ? `Spoken user command: "${transcriptText}"` : 'Listen carefully to the attached audio recording of the user speaking their activity/activities.'}

Instructions:
1. Accurately transcribe what the user said in "transcript".
2. Extract 1 or more distinct schedule activities mentioned by the user into "activities".
3. For each activity:
   - "date": YYYY-MM-DD date for this activity. If the user explicitly mentions a day/month (e.g. "21/12", "21 Disember", "22/12", "esok", "tomorrow"), compute the exact YYYY-MM-DD relative to today (${todayDate}). Otherwise use the selected date "${selectedDate}".
   - "title": clean, concise activity name.
   - "time": start time in 24-hour HH:MM format. If user mentioned a time (e.g., "jam 9 pagi", "3:30 petang", "at 10"), use that exact time. If no time was spoken, pick the next logical free slot after ${currentTime} or after existing activities.
   - "endTime": end time in 24-hour HH:MM format (default 30–60 min after start time if duration wasn't spoken).
   - "priority": automatically analyze & set "utama" or "biasa".
   - "energyRequired": automatically analyze & set "rendah", "sederhana", or "tinggi".
   - "category": automatically pick "rutin" | "kerja" | "rehat" | "keluarga" | "perjalanan".
   - "notes": optional brief note (empty string if none).
   - "reminderEnabled": boolean — set true if priority is "utama" OR user mentions a reminder/alert ("ingatkan", "amaran", "remind me", "alert"); otherwise false.
   - "reminderMinutesBefore": integer minutes before start time to alert (e.g., if user says "30 minit sebelum", set 30; if user says "1 jam sebelum", set 60; default 30 when reminderEnabled is true).
4. Write a concise 1-sentence "summary" in ${langName}.
If the audio is silent or unintelligible, return an empty activities array and explain briefly in "summary".`;

      const interactionInput = hasAudio
        ? [
            {
              type: 'audio' as const,
              mime_type: rawAudioMime,
              data: cleanAudioBase64,
            },
            {
              type: 'text' as const,
              text: prompt,
            },
          ]
        : prompt;

      const interaction = await ai.interactions.create({
        model,
        input: interactionInput,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              transcript: { type: 'string' },
              summary: { type: 'string' },
              activities: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    date: { type: 'string' },
                    title: { type: 'string' },
                    time: { type: 'string' },
                    endTime: { type: 'string' },
                    priority: { type: 'string', enum: ['utama', 'biasa'] },
                    energyRequired: {
                      type: 'string',
                      enum: ['rendah', 'sederhana', 'tinggi'],
                    },
                    category: {
                      type: 'string',
                      enum: ['rutin', 'kerja', 'rehat', 'keluarga', 'perjalanan'],
                    },
                    notes: { type: 'string' },
                    reminderEnabled: { type: 'boolean' },
                    reminderMinutesBefore: { type: 'integer' },
                  },
                  required: [
                    'date',
                    'title',
                    'time',
                    'endTime',
                    'priority',
                    'energyRequired',
                    'category',
                    'reminderEnabled',
                    'reminderMinutesBefore',
                  ],
                },
              },
            },
            required: ['transcript', 'summary', 'activities'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || '{}') as {
        transcript?: string;
        summary?: string;
        activities?: Array<Record<string, unknown>>;
      };

      const rawActivities = Array.isArray(parsed.activities) ? parsed.activities : [];
      const sanitizedActivities = rawActivities
        .slice(0, 6)
        .filter((a) => typeof a?.title === 'string' && a.title.trim().length > 0)
        .map((a) => {
          const start = sanitizeHHMM(a.time, currentTime);
          const [sh, sm] = start.split(':').map(Number);
          const defaultEndMin = (sh * 60 + sm + 45) % 1440;
          const fallbackEnd = `${String(Math.floor(defaultEndMin / 60)).padStart(2, '0')}:${String(defaultEndMin % 60).padStart(2, '0')}`;
          const safePriority: 'utama' | 'biasa' = VALID_PRIORITIES.has(String(a.priority))
            ? (String(a.priority) as 'utama' | 'biasa')
            : 'biasa';
          const rawMins = Number(a.reminderMinutesBefore);
          const safeReminderMins =
            Number.isFinite(rawMins) && rawMins >= 1 && rawMins <= 180
              ? Math.round(rawMins)
              : 30;
          const safeReminderEnabled =
            typeof a.reminderEnabled === 'boolean'
              ? a.reminderEnabled
              : safePriority === 'utama';
          const rawDate = typeof a.date === 'string' ? a.date.trim() : '';
          const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : selectedDate;
          return {
            date: safeDate,
            title: String(a.title).trim().slice(0, 140),
            time: start,
            endTime: sanitizeHHMM(a.endTime, fallbackEnd),
            priority: safePriority,
            energyRequired: VALID_ENERGIES.has(String(a.energyRequired))
              ? (String(a.energyRequired) as 'rendah' | 'sederhana' | 'tinggi')
              : 'sederhana',
            category: VALID_CATEGORIES.has(String(a.category))
              ? (String(a.category) as 'rutin' | 'kerja' | 'rehat' | 'keluarga' | 'perjalanan')
              : 'kerja',
            notes: typeof a.notes === 'string' ? a.notes.trim().slice(0, 160) : '',
            reminderEnabled: safeReminderEnabled,
            reminderMinutesBefore: safeReminderMins,
          };
        });

      return NextResponse.json({
        transcript:
          typeof parsed.transcript === 'string' && parsed.transcript.trim()
            ? parsed.transcript.trim()
            : transcriptText,
        summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : '',
        activities: sanitizedActivities,
        modelUsed: model,
      });
    }

    return NextResponse.json(
      { error: `Tindakan AI tidak dikenali: ${action}` },
      { status: 400 }
    );
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
