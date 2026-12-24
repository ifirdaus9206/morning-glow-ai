import { getEffectiveEnergyMetrics } from './energyEngine';
import type {
  CarryItem,
  DepartureConfig,
  EnergyLevel,
  EnergyProfile,
  FamilyHomeHubState,
  FamilyTask,
  HygieneItem,
  MotivationState,
  ScheduleItem,
  WeatherData,
} from './types';

export interface DailySummaryExportPayload {
  userName: string;
  dateLabel: string;
  weather: WeatherData | null;
  departure: DepartureConfig;
  recommendedDeparture: string;
  energy: EnergyProfile;
  schedule: ScheduleItem[];
  familyTasks: FamilyTask[];
  hygieneItems: HygieneItem[];
  carryItems: CarryItem[];
  familyHomeHub?: FamilyHomeHubState;
  motivation?: MotivationState;
}

const ENERGY_LABEL_MS: Record<EnergyLevel, string> = {
  tinggi: 'Tinggi',
  sederhana: 'Sederhana',
  rendah: 'Rendah',
};

const RESOURCE_LABEL_MS: Record<FamilyTask['resource'], string> = {
  bilik_air: 'Bilik Air',
  dapur: 'Dapur',
  kenderaan: 'Kenderaan',
  umum: 'Umum',
};

function sanitizeFileSlug(label: string): string {
  const cleaned = (label || 'hari-ini')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'hari-ini';
}

export function buildDailySummaryText(payload: DailySummaryExportPayload): string {
  const metrics = getEffectiveEnergyMetrics(payload.energy);
  const sortedSchedule = [...payload.schedule].sort((a, b) =>
    a.time.localeCompare(b.time)
  );
  const completedSchedule = sortedSchedule.filter((s) => s.completed).length;
  const completedFamily = payload.familyTasks.filter((f) => f.done).length;
  const completedHygiene = payload.hygieneItems.filter((h) => h.completedToday).length;
  const checkedCarry = payload.carryItems.filter((c) => c.checked).length;

  const lines: string[] = [];
  lines.push('============================================================');
  lines.push('MORNINGGLOW — RUMUSAN JADUAL HARIAN & SENARAI SEMAK KELUARGA');
  lines.push('============================================================');
  lines.push(`Tarikh       : ${payload.dateLabel}`);
  if (payload.userName.trim()) {
    lines.push(`Pengguna     : ${payload.userName.trim()}`);
  }
  if (payload.weather) {
    lines.push(
      `Cuaca        : ${payload.weather.city} — ${payload.weather.tempC}°C (${payload.weather.conditionLabel}, hujan ${payload.weather.rainChance}%)`
    );
  }
  if (payload.departure.destination.trim()) {
    lines.push(
      `Bertolak     : ${payload.recommendedDeparture} -> ${payload.departure.destination.trim()}`
    );
  }
  lines.push('');

  lines.push('1. PROFIL TENAGA & RUTIN TIDUR');
  lines.push('------------------------------------------------------------');
  lines.push(
    `Rutin Tidur         : ${payload.energy.bedTime} -> Bangun ${payload.energy.recommendedWake} (${metrics.sleepHoursFormatted})`
  );
  lines.push(`Waktu Tenaga Puncak : ${metrics.peakStart} - ${metrics.peakEnd}`);
  lines.push(
    `Taburan Tenaga      : Pagi (${ENERGY_LABEL_MS[payload.energy.pagi]}) | Tengah Hari (${ENERGY_LABEL_MS[payload.energy.tengahHari]}) | Petang (${ENERGY_LABEL_MS[payload.energy.petang]})`
  );
  lines.push('');

  lines.push(
    `2. JADUAL HARIAN (${completedSchedule}/${sortedSchedule.length} selesai)`
  );
  lines.push('------------------------------------------------------------');
  if (sortedSchedule.length === 0) {
    lines.push('  Tiada aktiviti dijadualkan untuk tarikh ini.');
  } else {
    for (const item of sortedSchedule) {
      const box = item.completed ? '[x]' : '[ ]';
      const prio = item.priority === 'utama' ? 'Utama' : 'Biasa';
      const eng = ENERGY_LABEL_MS[item.energyRequired];
      lines.push(
        `  ${box} ${item.time}-${item.endTime}  ${item.title} (${prio}, Tenaga: ${eng})`
      );
      if (item.notes?.trim()) {
        lines.push(`      Nota: ${item.notes.trim()}`);
      }
    }
  }
  lines.push('');

  lines.push(
    `3. SENARAI SEMAK KELUARGA (${completedFamily}/${payload.familyTasks.length} selesai)`
  );
  lines.push('------------------------------------------------------------');
  if (payload.familyTasks.length === 0) {
    lines.push('  Tiada tugasan keluarga direkodkan.');
  } else {
    const sortedFamily = [...payload.familyTasks].sort((a, b) =>
      a.time.localeCompare(b.time)
    );
    for (const f of sortedFamily) {
      const box = f.done ? '[x]' : '[ ]';
      lines.push(
        `  ${box} ${f.time}-${f.endTime}  ${f.memberName}: ${f.task} (${RESOURCE_LABEL_MS[f.resource]})`
      );
    }
  }
  lines.push('');

  const chores = payload.familyHomeHub?.chores || [];
  if (chores.length > 0) {
    const doneChores = chores.filter((c) => c.done).length;
    lines.push(
      `4. TUGASAN RUMAH TANGGA (${doneChores}/${chores.length} selesai)`
    );
    lines.push('------------------------------------------------------------');
    for (const c of chores) {
      const box = c.done ? '[x]' : '[ ]';
      lines.push(`  ${box} ${c.title} — ${c.assignee} (${c.frequency})`);
    }
    lines.push('');
  }

  const shopping = payload.familyHomeHub?.shopping || [];
  if (shopping.length > 0) {
    const bought = shopping.filter((s) => s.bought).length;
    lines.push(
      `5. SENARAI BELI-BELAH KELUARGA (${bought}/${shopping.length} dibeli)`
    );
    lines.push('------------------------------------------------------------');
    for (const s of shopping) {
      const box = s.bought ? '[x]' : '[ ]';
      lines.push(
        `  ${box} ${s.name}${s.quantity ? ` (${s.quantity})` : ''} — ${s.category}`
      );
    }
    lines.push('');
  }

  lines.push(
    `SENARAI BARANG DIBAWA (${checkedCarry}/${payload.carryItems.length}) & PENJAGAAN DIRI (${completedHygiene}/${payload.hygieneItems.length})`
  );
  lines.push('------------------------------------------------------------');
  if (payload.carryItems.length > 0) {
    lines.push(
      '  Barang Dibawa : ' +
        payload.carryItems
          .map((c) => `${c.checked ? '[x]' : '[ ]'} ${c.label}`)
          .join(', ')
    );
  }
  if (payload.hygieneItems.length > 0) {
    lines.push(
      '  Penjagaan Diri: ' +
        payload.hygieneItems
          .map((h) => `${h.completedToday ? '[x]' : '[ ]'} ${h.label}`)
          .join(', ')
    );
  }
  if (payload.motivation?.focusAction) {
    lines.push('');
    lines.push(`Tindakan Fokus Hari Ini: ${payload.motivation.focusAction}`);
  }
  lines.push('============================================================');

  return lines.join('\n');
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadDailySummaryText(payload: DailySummaryExportPayload): void {
  const text = buildDailySummaryText(payload);
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(
    blob,
    `morningglow-rumusan-${sanitizeFileSlug(payload.dateLabel)}.txt`
  );
}

// --- Zero-dependency PDF 1.4 Writer (iframe-safe direct Blob download) ---

function toPdfSafeAscii(input: string): string {
  return (input || '')
    .replace(/→/g, '->')
    .replace(/—|–/g, '-')
    .replace(/•|·/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/°/g, ' deg ')
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLine(text: string, maxChars: number): string[] {
  const clean = text.trim();
  if (!clean) return [''];
  if (clean.length <= maxChars) return [clean];
  const words = clean.split(/\s+/);
  const out: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ' ' + w;
    } else {
      out.push(current);
      current = w;
    }
  }
  if (current) out.push(current);
  return out;
}

interface PdfLineSpec {
  kind: 'title' | 'subtitle' | 'section' | 'body' | 'muted' | 'spacer' | 'rule';
  text?: string;
}

function buildPdfLines(payload: DailySummaryExportPayload): PdfLineSpec[] {
  const metrics = getEffectiveEnergyMetrics(payload.energy);
  const sortedSchedule = [...payload.schedule].sort((a, b) =>
    a.time.localeCompare(b.time)
  );
  const completedSchedule = sortedSchedule.filter((s) => s.completed).length;
  const completedFamily = payload.familyTasks.filter((f) => f.done).length;
  const completedHygiene = payload.hygieneItems.filter((h) => h.completedToday).length;
  const checkedCarry = payload.carryItems.filter((c) => c.checked).length;

  const specs: PdfLineSpec[] = [];
  specs.push({
    kind: 'title',
    text: 'MorningGlow - Rumusan Harian & Keluarga',
  });
  const metaParts = [
    `Tarikh: ${payload.dateLabel}`,
    payload.userName.trim() ? `Pengguna: ${payload.userName.trim()}` : '',
    payload.weather
      ? `Cuaca: ${payload.weather.city} ${payload.weather.tempC}C (${payload.weather.conditionLabel})`
      : '',
  ].filter(Boolean);
  specs.push({ kind: 'subtitle', text: metaParts.join('  |  ') });
  if (payload.departure.destination.trim()) {
    specs.push({
      kind: 'muted',
      text: `Cadangan Bertolak: ${payload.recommendedDeparture} -> ${payload.departure.destination.trim()}`,
    });
  }
  specs.push({ kind: 'rule' });

  // Section 1: Energy & Sleep
  specs.push({ kind: 'section', text: '1. Profil Tenaga & Rutin Tidur' });
  specs.push({
    kind: 'body',
    text: `Tidur ${payload.energy.bedTime} -> Bangun ${payload.energy.recommendedWake} (${metrics.sleepHoursFormatted})  |  Waktu Tenaga Puncak: ${metrics.peakStart} - ${metrics.peakEnd}`,
  });
  specs.push({
    kind: 'muted',
    text: `Taburan Tenaga: Pagi (${ENERGY_LABEL_MS[payload.energy.pagi]})  |  Tengah Hari (${ENERGY_LABEL_MS[payload.energy.tengahHari]})  |  Petang (${ENERGY_LABEL_MS[payload.energy.petang]})`,
  });
  specs.push({ kind: 'spacer' });

  // Section 2: Daily Schedule
  specs.push({
    kind: 'section',
    text: `2. Rumusan Jadual Harian (${completedSchedule}/${sortedSchedule.length} selesai)`,
  });
  if (sortedSchedule.length === 0) {
    specs.push({
      kind: 'muted',
      text: 'Tiada aktiviti dijadualkan untuk tarikh ini.',
    });
  } else {
    for (const item of sortedSchedule) {
      const box = item.completed ? '[x]' : '[ ]';
      const prio = item.priority === 'utama' ? 'Utama' : 'Biasa';
      const eng = ENERGY_LABEL_MS[item.energyRequired];
      specs.push({
        kind: 'body',
        text: `${box}  ${item.time}-${item.endTime}   ${item.title}  (${prio}, Tenaga: ${eng})`,
      });
      if (item.notes?.trim()) {
        specs.push({ kind: 'muted', text: `     Nota: ${item.notes.trim()}` });
      }
    }
  }
  specs.push({ kind: 'spacer' });

  // Section 3: Family Checklist
  specs.push({
    kind: 'section',
    text: `3. Senarai Semak Keluarga (${completedFamily}/${payload.familyTasks.length} selesai)`,
  });
  if (payload.familyTasks.length === 0) {
    specs.push({ kind: 'muted', text: 'Tiada tugasan keluarga direkodkan.' });
  } else {
    const sortedFamily = [...payload.familyTasks].sort((a, b) =>
      a.time.localeCompare(b.time)
    );
    for (const f of sortedFamily) {
      const box = f.done ? '[x]' : '[ ]';
      specs.push({
        kind: 'body',
        text: `${box}  ${f.time}-${f.endTime}   ${f.memberName}: ${f.task} (${RESOURCE_LABEL_MS[f.resource]})`,
      });
    }
  }

  const chores = payload.familyHomeHub?.chores || [];
  if (chores.length > 0) {
    specs.push({ kind: 'spacer' });
    const doneChores = chores.filter((c) => c.done).length;
    specs.push({
      kind: 'section',
      text: `4. Tugasan Rumah Tangga (${doneChores}/${chores.length} selesai)`,
    });
    for (const c of chores) {
      specs.push({
        kind: 'body',
        text: `${c.done ? '[x]' : '[ ]'}  ${c.title} - ${c.assignee} (${c.frequency})`,
      });
    }
  }

  const shopping = payload.familyHomeHub?.shopping || [];
  if (shopping.length > 0) {
    specs.push({ kind: 'spacer' });
    const bought = shopping.filter((s) => s.bought).length;
    specs.push({
      kind: 'section',
      text: `5. Senarai Beli-Belah (${bought}/${shopping.length} dibeli)`,
    });
    for (const s of shopping) {
      specs.push({
        kind: 'body',
        text: `${s.bought ? '[x]' : '[ ]'}  ${s.name}${s.quantity ? ` (${s.quantity})` : ''} - ${s.category}`,
      });
    }
  }

  specs.push({ kind: 'spacer' });
  specs.push({
    kind: 'section',
    text: `Senarai Barang Dibawa (${checkedCarry}/${payload.carryItems.length}) & Penjagaan Diri (${completedHygiene}/${payload.hygieneItems.length})`,
  });
  if (payload.carryItems.length > 0) {
    specs.push({
      kind: 'body',
      text:
        'Barang Dibawa: ' +
        payload.carryItems
          .map((c) => `${c.checked ? '[x]' : '[ ]'} ${c.label}`)
          .join(', '),
    });
  }
  if (payload.hygieneItems.length > 0) {
    specs.push({
      kind: 'body',
      text:
        'Penjagaan Diri: ' +
        payload.hygieneItems
          .map((h) => `${h.completedToday ? '[x]' : '[ ]'} ${h.label}`)
          .join(', '),
    });
  }
  if (payload.motivation?.focusAction) {
    specs.push({ kind: 'spacer' });
    specs.push({ kind: 'rule' });
    specs.push({
      kind: 'muted',
      text: `Fokus Utama Hari Ini: ${payload.motivation.focusAction}`,
    });
  }

  return specs;
}

function generatePdfBytes(specs: PdfLineSpec[]): Uint8Array {
  const PAGE_W = 595;
  const PAGE_H = 842;
  const MARGIN_X = 48;
  const TOP_Y = 790;
  const BOTTOM_Y = 58;

  const pages: string[][] = [[]];
  let y = TOP_Y;

  const ensureSpace = (needed: number) => {
    if (y - needed < BOTTOM_Y) {
      pages.push([]);
      y = TOP_Y;
    }
  };

  const pushCmd = (cmd: string) => {
    pages[pages.length - 1].push(cmd);
  };

  for (const spec of specs) {
    if (spec.kind === 'spacer') {
      y -= 10;
      continue;
    }
    if (spec.kind === 'rule') {
      ensureSpace(14);
      pushCmd('0.88 0.80 0.72 RG 0.8 w');
      pushCmd(`${MARGIN_X} ${y} m ${PAGE_W - MARGIN_X} ${y} l S`);
      y -= 14;
      continue;
    }

    const fontRef =
      spec.kind === 'title' || spec.kind === 'section' ? '/F2' : '/F1';
    const fontSize =
      spec.kind === 'title'
        ? 16
        : spec.kind === 'section'
          ? 12
          : spec.kind === 'subtitle'
            ? 10
            : spec.kind === 'muted'
              ? 9.5
              : 10.5;
    const lineHeight = fontSize + 5;
    const maxChars =
      spec.kind === 'title' ? 56 : spec.kind === 'section' ? 74 : 84;
    const colorCmd =
      spec.kind === 'title'
        ? '0.23 0.18 0.15 rg'
        : spec.kind === 'section'
          ? '0.85 0.42 0.26 rg'
          : spec.kind === 'muted'
            ? '0.45 0.38 0.34 rg'
            : '0.20 0.16 0.14 rg';

    const wrapped = wrapLine(spec.text || '', maxChars);
    ensureSpace(wrapped.length * lineHeight + (spec.kind === 'section' ? 4 : 0));

    for (const line of wrapped) {
      ensureSpace(lineHeight);
      const safe = toPdfSafeAscii(line);
      pushCmd(
        `BT ${colorCmd} ${fontRef} ${fontSize} Tf ${MARGIN_X} ${y} Td (${safe}) Tj ET`
      );
      y -= lineHeight;
    }
    if (spec.kind === 'title' || spec.kind === 'section') {
      y -= 3;
    }
  }

  // Add subtle footer with page number on every page
  const totalPages = pages.length;
  pages.forEach((cmds, idx) => {
    cmds.push('0.90 0.85 0.79 RG 0.5 w');
    cmds.push(`${MARGIN_X} 42 m ${PAGE_W - MARGIN_X} 42 l S`);
    const footerText = toPdfSafeAscii(
      `MorningGlow  |  Halaman ${idx + 1} daripada ${totalPages}`
    );
    cmds.push(
      `BT 0.52 0.46 0.41 rg /F1 8.5 Tf ${MARGIN_X} 28 Td (${footerText}) Tj ET`
    );
  });

  // Assemble PDF objects:
  // 1: Catalog, 2: Pages, 3: Font Helvetica (/F1), 4: Font Helvetica-Bold (/F2),
  // 5..: alternating Page & Content Stream objects
  const objects: string[] = [];
  const pageObjNums: number[] = [];

  // Placeholder slots 1..4
  objects.push('');
  objects.push('');
  objects.push(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
  );
  objects.push(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
  );

  for (const cmds of pages) {
    const contentStream = cmds.join('\n');
    const pageObjNum = objects.length + 1;
    const contentObjNum = objects.length + 2;
    pageObjNums.push(pageObjNum);

    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>`
    );
    objects.push(
      `<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream`
    );
  }

  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Kids [${pageObjNums
    .map((n) => `${n} 0 R`)
    .join(' ')}] /Count ${pageObjNums.length} >>`;

  const chunks: string[] = ['%PDF-1.4\n'];
  const offsets: number[] = [0];
  let byteOffset = chunks[0].length;

  objects.forEach((body, idx) => {
    offsets.push(byteOffset);
    const objStr = `${idx + 1} 0 obj\n${body}\nendobj\n`;
    chunks.push(objStr);
    byteOffset += objStr.length;
  });

  const xrefOffset = byteOffset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(xref, trailer);

  const fullStr = chunks.join('');
  const bytes = new Uint8Array(fullStr.length);
  for (let i = 0; i < fullStr.length; i++) {
    bytes[i] = fullStr.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export function downloadDailySummaryPdf(payload: DailySummaryExportPayload): void {
  const specs = buildPdfLines(payload);
  const bytes = generatePdfBytes(specs);
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([buffer], { type: 'application/pdf' });
  triggerBlobDownload(
    blob,
    `morningglow-rumusan-${sanitizeFileSlug(payload.dateLabel)}.pdf`
  );
}
