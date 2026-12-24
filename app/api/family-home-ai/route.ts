import { NextRequest, NextResponse } from 'next/server';
import { formatGeminiError, getGeminiClient, selectAutoModel } from '@/lib/gemini';
import { getLanguageMeta } from '@/lib/i18n';

const COMPLEX_ACTIONS = new Set(['home_repair', 'chore_distribute', 'event_plan']);
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BASE64_LENGTH = 6_000_000;

export async function POST(req: NextRequest) {
  try {
    let body: Record<string, any>;
    try {
      const parsed = await req.json();
      if (!parsed || typeof parsed !== 'object') {
        return NextResponse.json({ error: 'Format permintaan AI keluarga tidak sah.' }, { status: 400 });
      }
      body = parsed;
    } catch {
      return NextResponse.json({ error: 'Format permintaan AI keluarga tidak sah.' }, { status: 400 });
    }
    const action = typeof body?.action === 'string' ? body.action : '';
    const langMeta = getLanguageMeta(typeof body?.language === 'string' ? body.language : 'ms');
    const langName = langMeta.aiLanguageName;
    const model = selectAutoModel(COMPLEX_ACTIONS.has(action) ? 'complex' : 'simple');

    if (!action) {
      return NextResponse.json({ error: 'Tindakan AI keluarga tidak dinyatakan.' }, { status: 400 });
    }

    const ai = getGeminiClient();

    // 1. Children's Learning Assistant
    if (action === 'child_learning') {
      const childName = String(body?.childName || 'Anak').trim().slice(0, 60);
      const ageYears = Math.max(3, Math.min(17, Number(body?.ageYears) || 8));
      const subject = String(body?.subject || 'Matematik Asas').trim().slice(0, 100);
      const level = String(body?.level || 'Sederhana').trim().slice(0, 60);

      const prompt = `You are a warm, skilled Children's Learning Assistant helping parents guide their child at home.
CRITICAL LANGUAGE RULE: Write ALL human-readable fields strictly in ${langName}.
Child profile:
- Name: ${childName}
- Age: ${ageYears} years old
- Subject / Topic: ${subject}
- Level: ${level}

Create an engaging, age-appropriate mini practice worksheet with:
- topicTitle: clear lesson focus
- parentTip: 2 practical sentences showing the parent how to explain this patiently
- questions: exactly 4 fun, clear practice questions suited to age ${ageYears}, each with a gentle hint and the exact answer.`;

      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              topicTitle: { type: 'string' },
              parentTip: { type: 'string' },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    hint: { type: 'string' },
                    answer: { type: 'string' },
                  },
                  required: ['question', 'hint', 'answer'],
                },
              },
            },
            required: ['topicTitle', 'parentTip', 'questions'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      return NextResponse.json({
        plan: {
          childName,
          ageYears,
          subject,
          level,
          topicTitle: parsed.topicTitle || subject,
          parentTip: parsed.parentTip || '',
          questions: Array.isArray(parsed.questions) ? parsed.questions.slice(0, 5) : [],
          generatedAt: new Date().toLocaleTimeString('ms-MY', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
        modelUsed: model,
      });
    }

    // 2. AI Parenting Activity Planner
    if (action === 'parenting_activities') {
      const ages = String(body?.ages || '6 & 9 tahun').trim().slice(0, 80);
      const duration = String(body?.duration || '1-2 jam').trim().slice(0, 60);
      const budgetRM = Math.max(0, Math.min(2000, Number(body?.budgetRM) || 30));
      const setting = String(body?.setting || 'Dalam rumah & luar rumah').trim().slice(0, 80);

      const prompt = `You are an AI Parenting Activity Planner suggesting screen-free, meaningful family bonding ideas.
CRITICAL LANGUAGE RULE: Write ALL fields strictly in ${langName}.
Constraints:
- Kids' ages: ${ages}
- Available time: ${duration}
- Maximum budget: RM ${budgetRM}
- Preferred setting: ${setting}

Suggest exactly 3 creative, realistic family activities that fit within RM ${budgetRM} and ${duration}.`;

      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              ideas: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    durationLabel: { type: 'string' },
                    estimatedBudgetRM: { type: 'number' },
                    setting: { type: 'string' },
                    materials: { type: 'array', items: { type: 'string' } },
                    steps: { type: 'string' },
                    learningBenefit: { type: 'string' },
                  },
                  required: [
                    'title',
                    'durationLabel',
                    'estimatedBudgetRM',
                    'setting',
                    'materials',
                    'steps',
                    'learningBenefit',
                  ],
                },
              },
            },
            required: ['ideas'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      return NextResponse.json({
        ideas: Array.isArray(parsed.ideas) ? parsed.ideas.slice(0, 4) : [],
        modelUsed: model,
      });
    }

    // 3. Household Chore Manager (Fair distribution)
    if (action === 'chore_distribute') {
      const members = String(body?.members || 'Ayah, Ibu, Kakak, Adik').trim().slice(0, 200);
      const existingChores = Array.isArray(body?.chores) ? body.chores : [];

      const prompt = `You are a fair Household Chore Manager AI.
CRITICAL LANGUAGE RULE: Write ALL human-readable fields ("summary", "title", "assignee") strictly in ${langName}. Keep "frequency" strictly one of "harian", "mingguan", "hujung_minggu".
Family members available: ${members}
Existing chores (if empty, propose 6-8 essential household chores covering kitchen, laundry, floor, trash, bathroom, and tidying):
${JSON.stringify(existingChores, null, 2)}

Distribute the chores FAIRLY among the family members so total effortPoints (1 to 5 per chore) are well balanced and age-appropriate. Return the balanced chores array and a short fairness summary.`;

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
              chores: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    title: { type: 'string' },
                    assignee: { type: 'string' },
                    frequency: {
                      type: 'string',
                      enum: ['harian', 'mingguan', 'hujung_minggu'],
                    },
                    effortPoints: { type: 'number' },
                    done: { type: 'boolean' },
                  },
                  required: ['id', 'title', 'assignee', 'frequency', 'effortPoints', 'done'],
                },
              },
            },
            required: ['summary', 'chores'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      return NextResponse.json({
        summary: parsed.summary || '',
        chores: Array.isArray(parsed.chores) ? parsed.chores : [],
        modelUsed: model,
      });
    }

    // 4. Family Shopping Coordinator (Merge duplicates across family members)
    if (action === 'shopping_merge') {
      const items = Array.isArray(body?.items) ? body.items : [];
      if (items.length === 0) {
        return NextResponse.json(
          { error: 'Sila tambah sekurang-kurangnya satu barang sebelum digabungkan.' },
          { status: 400 }
        );
      }

      const prompt = `You are a Family Shopping Coordinator AI that eliminates duplicate purchases across family members.
CRITICAL LANGUAGE RULE: Write ALL human-readable fields strictly in ${langName}.
Raw family shopping list:
${JSON.stringify(items, null, 2)}

Tasks:
1. Detect duplicate or overlapping items (e.g. "Susu" requested by Ayah + "Susu segar" requested by Ibu) and merge them into ONE single line item with combined quantity and combined requestedBy names (e.g. "Ayah, Ibu").
2. Organize each item cleanly into a store aisle category (e.g. "Basah & Segar", "Barangan Kering", "Tenusu & Roti", "Keperluan Rumah").
3. Preserve bought: true status if already bought.
4. Return duplicatesRemoved count and a concise summary.`;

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
              duplicatesRemoved: { type: 'number' },
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    name: { type: 'string' },
                    quantity: { type: 'string' },
                    category: { type: 'string' },
                    requestedBy: { type: 'string' },
                    bought: { type: 'boolean' },
                  },
                  required: ['id', 'name', 'quantity', 'category', 'requestedBy', 'bought'],
                },
              },
            },
            required: ['summary', 'duplicatesRemoved', 'items'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      return NextResponse.json({
        summary: parsed.summary || '',
        duplicatesRemoved: Number(parsed.duplicatesRemoved) || 0,
        items: Array.isArray(parsed.items) ? parsed.items : items,
        modelUsed: model,
      });
    }

    // 5. Home Repair Assistant (Text + Optional Photo Multimodal Diagnosis)
    if (action === 'home_repair') {
      const description = String(body?.description || '').trim().slice(0, 800);
      const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      const imageMimeType =
        typeof body?.imageMimeType === 'string' ? body.imageMimeType.trim() : '';

      if (!description && !imageBase64) {
        return NextResponse.json(
          { error: 'Sila nyatakan masalah rumah atau muat naik gambar kerosakan.' },
          { status: 400 }
        );
      }

      if (imageBase64) {
        if (!ALLOWED_IMAGE_MIMES.has(imageMimeType)) {
          return NextResponse.json(
            { error: 'Format gambar mestilah JPG, PNG atau WebP.' },
            { status: 400 }
          );
        }
        if (imageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
          return NextResponse.json(
            { error: 'Saiz gambar terlalu besar. Sila gunakan gambar lebih kecil.' },
            { status: 400 }
          );
        }
      }

      const textPrompt = `You are a safety-first Home Repair Assistant AI helping homeowners diagnose household issues and take safe initial steps.
CRITICAL LANGUAGE RULE: Write ALL human-readable fields strictly in ${langName}. Keep "severity" strictly one of "rendah", "sederhana", "tinggi".
Homeowner description: "${description || 'Lihat gambar kerosakan yang dilampirkan.'}"

Analyze the issue carefully (and inspect the attached photo if provided). Provide:
- issueTitle: clear name of the problem
- probableCause: most likely technical cause in plain language
- severity: "rendah", "sederhana", or "tinggi"
- safetyWarning: mandatory first safety precaution (e.g., shut off MCB breaker / water main valve / ventilate gas)
- toolsNeeded: list of basic tools/materials
- initialSteps: 4-5 clear, safe initial troubleshooting or temporary repair steps
- whenToCallPro: clear criteria when a licensed plumber/electrician/technician MUST be called`;

      const inputPayload = imageBase64
        ? [
            { type: 'image' as const, mime_type: imageMimeType, data: imageBase64 },
            { type: 'text' as const, text: textPrompt },
          ]
        : textPrompt;

      const interaction = await ai.interactions.create({
        model,
        input: inputPayload,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              issueTitle: { type: 'string' },
              probableCause: { type: 'string' },
              severity: { type: 'string', enum: ['rendah', 'sederhana', 'tinggi'] },
              safetyWarning: { type: 'string' },
              toolsNeeded: { type: 'array', items: { type: 'string' } },
              initialSteps: { type: 'array', items: { type: 'string' } },
              whenToCallPro: { type: 'string' },
            },
            required: [
              'issueTitle',
              'probableCause',
              'severity',
              'safetyWarning',
              'toolsNeeded',
              'initialSteps',
              'whenToCallPro',
            ],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      return NextResponse.json({
        diagnosis: {
          ...parsed,
          analyzedAt: new Date().toLocaleTimeString('ms-MY', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
        modelUsed: model,
      });
    }

    // 6. Home Cleaning Planner
    if (action === 'cleaning_plan') {
      const homeType = String(body?.homeType || 'Rumah teres 3 bilik').trim().slice(0, 100);
      const members = String(body?.members || 'Ayah, Ibu').trim().slice(0, 150);

      const prompt = `You are a practical Home Cleaning Planner AI that creates a sustainable, realistic weekly home maintenance plan so the house stays consistently clean without burnout.
CRITICAL LANGUAGE RULE: Write ALL fields strictly in ${langName}.
Home profile: ${homeType}
Household members: ${members}

Create a balanced 7-task weekly room-by-room cleaning schedule (covering Dapur, Ruang Tamu, Bilik Air, Bilik Tidur, Halaman/Balkoni, Lantai) distributed evenly across the week.`;

      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              tasks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    room: { type: 'string' },
                    task: { type: 'string' },
                    daySchedule: { type: 'string' },
                    assignee: { type: 'string' },
                    done: { type: 'boolean' },
                  },
                  required: ['id', 'room', 'task', 'daySchedule', 'assignee', 'done'],
                },
              },
            },
            required: ['tasks'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      return NextResponse.json({
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        modelUsed: model,
      });
    }

    // 7. Family Event Planner
    if (action === 'event_plan') {
      const title = String(body?.title || 'Majlis Doa Selamat / Hari Jadi').trim().slice(0, 120);
      const date = String(body?.date || '').trim().slice(0, 30);
      const guestCount = Math.max(2, Math.min(1000, Number(body?.guestCount) || 25));
      const budgetRM = Math.max(0, Math.min(100000, Number(body?.budgetRM) || 500));
      const notes = String(body?.notes || '').trim().slice(0, 300);

      const prompt = `You are a Family Event Planner AI helping families organize gatherings smoothly without stress.
CRITICAL LANGUAGE RULE: Write ALL fields strictly in ${langName}.
Event details:
- Title: ${title}
- Date: ${date || 'Akan datang'}
- Guest count: ${guestCount} guests
- Budget: RM ${budgetRM}
- Notes: ${notes || 'Tiada nota tambahan'}

Create a practical preparation summary (including a quick budget breakdown tip for ${guestCount} guests within RM ${budgetRM}) and 7-8 sequential checklist items from 2 weeks before until event day.`;

      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              notes: { type: 'string' },
              checklist: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    label: { type: 'string' },
                    done: { type: 'boolean' },
                  },
                  required: ['id', 'label', 'done'],
                },
              },
            },
            required: ['notes', 'checklist'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      return NextResponse.json({
        notes: parsed.notes || notes,
        checklist: Array.isArray(parsed.checklist) ? parsed.checklist : [],
        modelUsed: model,
      });
    }

    // 8. Children's Screen Time Coach
    if (action === 'screen_time_coach') {
      const childName = String(body?.childName || 'Anak').trim().slice(0, 60);
      const ageYears = Math.max(2, Math.min(17, Number(body?.ageYears) || 8));
      const currentHabit = String(
        body?.currentHabit || 'Kerap menonton YouTube dan bermain permainan telefon selepas sekolah'
      )
        .trim()
        .slice(0, 300);

      const prompt = `You are a supportive Children's Screen Time Coach AI grounded in pediatric screen-hygiene guidelines.
CRITICAL LANGUAGE RULE: Write ALL human-readable fields strictly in ${langName}.
Child profile:
- Name: ${childName}
- Age: ${ageYears} years old
- Current screen challenge: ${currentHabit}

Recommend realistic, healthy daily screen rules:
- weekdayLimitMins: integer minutes per weekday (reasonable for age ${ageYears})
- weekendLimitMins: integer minutes per weekend day
- deviceCurfew: HH:MM bedtime cutoff (e.g. "20:30")
- allowedApps: concise list of recommended educational/safe content types
- coachAdvice: 2-3 practical, non-punitive coaching tips for parents to enforce transitions calmly.`;

      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              weekdayLimitMins: { type: 'number' },
              weekendLimitMins: { type: 'number' },
              deviceCurfew: { type: 'string' },
              allowedApps: { type: 'string' },
              coachAdvice: { type: 'string' },
            },
            required: [
              'weekdayLimitMins',
              'weekendLimitMins',
              'deviceCurfew',
              'allowedApps',
              'coachAdvice',
            ],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      return NextResponse.json({
        rule: {
          id: `scr-${Date.now()}`,
          childName,
          ageYears,
          weekdayLimitMins: Math.max(15, Math.min(240, Number(parsed.weekdayLimitMins) || 60)),
          weekendLimitMins: Math.max(30, Math.min(300, Number(parsed.weekendLimitMins) || 90)),
          deviceCurfew: parsed.deviceCurfew || '20:30',
          allowedApps: parsed.allowedApps || 'Aplikasi pembelajaran, bacaan & video terpilih',
          coachAdvice: parsed.coachAdvice || '',
        },
        modelUsed: model,
      });
    }

    return NextResponse.json({ error: `Tindakan tidak dikenali: ${action}` }, { status: 400 });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
