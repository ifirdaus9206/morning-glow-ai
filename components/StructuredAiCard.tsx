'use client';

import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Lightbulb,
  ListChecks,
  Sparkles,
} from 'lucide-react';

interface StructuredSection {
  title: string;
  paragraphs: string[];
  bullets: string[];
  ordered: boolean;
}

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
    .replace(/^#+\s*/, '')
    .trim();
}

function parseMarkdownToCards(raw: string): StructuredSection[] {
  const lines = raw.split(/\r?\n/);
  const sections: StructuredSection[] = [];
  let current: StructuredSection = {
    title: 'Ringkasan Utama',
    paragraphs: [],
    bullets: [],
    ordered: false,
  };

  const flush = () => {
    if (current.paragraphs.length > 0 || current.bullets.length > 0) {
      sections.push(current);
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Heading line (### / ## / # or bold standalone heading)
    if (/^#{1,4}\s+/.test(line) || (/^\*\*[^*]{3,80}\*\*:?$/.test(line) && !line.includes('. '))) {
      flush();
      current = {
        title: stripInlineMarkdown(line).replace(/:$/, ''),
        paragraphs: [],
        bullets: [],
        ordered: false,
      };
      continue;
    }

    // Numbered list item
    const numMatch = line.match(/^(\d+)[.)]\s+(.+)$/);
    if (numMatch) {
      current.ordered = true;
      current.bullets.push(stripInlineMarkdown(numMatch[2]));
      continue;
    }

    // Bullet item
    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      current.bullets.push(stripInlineMarkdown(bulletMatch[1]));
      continue;
    }

    current.paragraphs.push(stripInlineMarkdown(line));
  }

  flush();
  return sections;
}

interface StructuredAiCardProps {
  markdown: string;
  compact?: boolean;
}

export default function StructuredAiCard({ markdown, compact = false }: StructuredAiCardProps) {
  const sections = useMemo(() => parseMarkdownToCards(markdown || ''), [markdown]);

  if (sections.length === 0) return null;

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3.5'}>
      {sections.map((section, idx) => {
        const isFirst = idx === 0;
        const isTip = /tip|amaran|risiko|cadangan|keselamatan|warning/i.test(section.title);
        const Icon = isFirst ? Sparkles : isTip ? Lightbulb : section.ordered ? ListChecks : CheckCircle2;

        return (
          <div
            key={`${section.title}-${idx}`}
            className={`rounded-2xl border p-4 sm:p-5 space-y-2.5 ${
              isFirst
                ? 'bg-[#FFF7EE] dark:bg-[#2B201A] border-[#EED2BA] dark:border-[#4D3628]'
                : isTip
                  ? 'bg-[#FDF6E4] dark:bg-[#2B2518] border-[#EBD6A7] dark:border-[#4F4023]'
                  : 'bg-white dark:bg-[#1E1814] border-[#EFE3D1] dark:border-[#3A3027]'
            }`}
          >
            <h4 className="flex items-center gap-2 text-[15px] sm:text-base font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isFirst
                    ? 'text-[#EE855E]'
                    : isTip
                      ? 'text-[#C8841E]'
                      : 'text-[#4E8577]'
                }`}
              />
              <span>{section.title}</span>
            </h4>

            {section.paragraphs.map((p, pIdx) => (
              <p
                key={pIdx}
                className="text-sm sm:text-[15px] text-[#4A3B31] dark:text-[#E2D6CB] leading-relaxed"
              >
                {p}
              </p>
            ))}

            {section.bullets.length > 0 && (
              <ul className="space-y-2 pt-0.5">
                {section.bullets.map((b, bIdx) => (
                  <li
                    key={bIdx}
                    className="flex items-start gap-2.5 text-sm sm:text-[15px] text-[#4A3B31] dark:text-[#E2D6CB] leading-relaxed"
                  >
                    {section.ordered ? (
                      <span className="w-5 h-5 rounded-md bg-[#FAD7C7] dark:bg-[#3A2820] text-[#B8502C] dark:text-[#F5A888] font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {bIdx + 1}
                      </span>
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#4E8577] shrink-0 mt-2" />
                    )}
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
