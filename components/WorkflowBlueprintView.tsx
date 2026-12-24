'use client';

import React, { useState } from 'react';
import { ArrowRight, Check, Copy, Printer } from 'lucide-react';
import { BONUS_IDEAS, WORKFLOW_MODULES } from '@/lib/defaults';
import { useI18n } from '@/lib/i18nContext';
import type { NavSection } from '@/lib/types';

interface WorkflowBlueprintViewProps {
  onNavigate: (section: NavSection) => void;
}

const PHASE_ACCENTS = [
  'text-[#D96B43]',
  'text-[#5C8F83]',
  'text-[#C98E26]',
  'text-[#6388A8]',
  'text-[#9A6FA3]',
];

export default function WorkflowBlueprintView({
  onNavigate,
}: WorkflowBlueprintViewProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const handleCopyMarkdown = async () => {
    const lines = [
      `# ${t.workflowView.title}`,
      '',
      `## ${t.workflowView.timelineTitle}`,
      ...WORKFLOW_MODULES.map(
        (m, i) =>
          `${i + 1}. **${m.name}** (${m.phase})\n   - ${m.problem}\n   - ${m.solution}\n   - ${m.output}`
      ),
      '',
      `## ${t.workflowView.bonusTitle}`,
      ...BONUS_IDEAS.map((b) => `- **${b.title}**: ${b.detail}`),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2E26] tracking-tight">
            {t.workflowView.title}
          </h1>
          <p className="text-[15px] text-[#7A6A5E] mt-1">{t.workflowView.subtitle}</p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#3B2E26] bg-[#FFF9F1] border border-[#EBDCCB] hover:bg-[#F5EBDC] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#6FA69A]" />
                <span>{t.workflowView.copiedBtn}</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#EE855E]" />
                <span>{t.workflowView.copyBtn}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-full shadow-[0_4px_10px_rgba(238,133,94,0.3)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{t.workflowView.printBtn}</span>
          </button>
        </div>
      </div>

      <section className="bg-[#FFF9F1] border border-[#EFE3D1] rounded-3xl p-6 shadow-[0_6px_18px_rgba(92,70,50,0.05)]">
        <h2 className="font-display text-lg font-bold text-[#3B2E26] mb-4">
          {t.workflowView.timelineTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { step: '01', title: t.scheduleView.wakeTitle, desc: t.overview.motivationTitle },
            { step: '02', title: t.familyView.hygieneTitle, desc: t.familyView.coordTitle },
            { step: '03', title: t.prepView.outfitTitle, desc: t.prepView.breakfastTitle },
            { step: '04', title: t.overview.scheduleTitle, desc: t.scheduleView.energyTitle },
            { step: '05', title: t.prepView.departureTitle, desc: t.researchView.title },
          ].map((phase, idx) => (
            <div key={phase.step} className="pt-3 border-t border-[#EFE3D1] space-y-1.5">
              <span className={`font-mono tabular-nums text-xs font-bold ${PHASE_ACCENTS[idx]}`}>
                {phase.step}
              </span>
              <h3 className="text-[15px] font-bold text-[#3B2E26]">{phase.title}</h3>
              <p className="text-sm text-[#6B5A4E] leading-relaxed">{phase.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#FFF9F1] border border-[#EFE3D1] rounded-3xl shadow-[0_6px_18px_rgba(92,70,50,0.05)] overflow-hidden">
        <div className="p-6 border-b border-[#F2E7D8]">
          <h2 className="font-display text-lg font-bold text-[#3B2E26]">
            {t.workflowView.matrixTitle}
          </h2>
          <p className="text-sm text-[#7A6A5E] mt-0.5">{t.workflowView.matrixSubtitle}</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-[#F2E7D8] text-xs font-semibold text-[#7A6A5E] uppercase tracking-wider">
                <th className="py-3.5 ps-6 pe-3 w-36">{t.workflowView.colPhase}</th>
                <th className="py-3.5 px-3 w-52">{t.workflowView.colModule}</th>
                <th className="py-3.5 px-3">{t.workflowView.colProblem}</th>
                <th className="py-3.5 px-3">{t.workflowView.colOutput}</th>
                <th className="py-3.5 ps-3 pe-6 w-24 text-end">{t.workflowView.colAccess}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3E9DB] text-sm">
              {WORKFLOW_MODULES.map((mod) => (
                <tr key={mod.id} className="hover:bg-[#FDF7EE] transition-colors">
                  <td className="py-4 ps-6 pe-3 font-mono text-xs text-[#7A6A5E] whitespace-nowrap">
                    {mod.phase}
                  </td>
                  <td className="py-4 px-3 font-bold text-[#3B2E26] text-[15px]">{mod.name}</td>
                  <td className="py-4 px-3 text-[#5A4B40] leading-relaxed">{mod.problem}</td>
                  <td className="py-4 px-3 text-[#4C3E35] leading-relaxed">
                    <p>{mod.solution}</p>
                    <p className="text-[#7A6A5E] mt-1">{mod.output}</p>
                  </td>
                  <td className="py-4 ps-3 pe-6 text-end">
                    <button
                      type="button"
                      onClick={() => onNavigate(mod.navTarget)}
                      className="inline-flex items-center gap-1 font-semibold text-[#EE855E] hover:text-[#D96B43] whitespace-nowrap cursor-pointer"
                    >
                      <span>{t.workflowView.openBtn}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-[#FFF9F1] border border-[#EFE3D1] rounded-3xl p-6 shadow-[0_6px_18px_rgba(92,70,50,0.05)] space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#3B2E26]">
            {t.workflowView.bonusTitle}
          </h2>
          <p className="text-sm text-[#7A6A5E] mt-0.5">{t.workflowView.bonusSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {BONUS_IDEAS.map((idea, idx) => (
            <div key={idea.title} className="pt-4 border-t border-[#F2E7D8] space-y-1.5">
              <h3 className="text-[15px] font-bold text-[#3B2E26]">
                0{idx + 1}. {idea.title}
              </h3>
              <p className="text-sm text-[#5A4B40] leading-relaxed">{idea.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
