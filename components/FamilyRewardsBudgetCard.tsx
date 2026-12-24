'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Gift,
  Printer,
  Star,
  Wallet,
} from 'lucide-react';
import type { FamilyHomeHubState } from '@/lib/types';

interface FamilyRewardsBudgetCardProps {
  familyHomeHub: FamilyHomeHubState;
  onUpdateFamilyHomeHub: (updater: (prev: FamilyHomeHubState) => FamilyHomeHubState) => void;
}

export default function FamilyRewardsBudgetCard({
  familyHomeHub,
  onUpdateFamilyHomeHub,
}: FamilyRewardsBudgetCardProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [goalDraft, setGoalDraft] = useState<string | null>(null);
  const [capDraft, setCapDraft] = useState<string | null>(null);

  const earnedStars = useMemo(
    () =>
      (familyHomeHub.chores || [])
        .filter((c) => c.done)
        .reduce((sum, c) => sum + (Number.isFinite(c.effortPoints) ? c.effortPoints : 1), 0),
    [familyHomeHub.chores]
  );

  const redeemedStars = Math.max(0, familyHomeHub.redeemedStars ?? 0);
  const availableStars = Math.max(0, earnedStars - redeemedStars);
  const goalTarget = Math.max(5, familyHomeHub.starGoalTarget ?? 20);
  const starPct = Math.min(100, Math.round((availableStars / goalTarget) * 100));
  const rewardLabel = familyHomeHub.starRewardLabel || 'Pilih filem & snek hujung minggu';

  const totalEventBudgetRM = useMemo(
    () => (familyHomeHub.events || []).reduce((sum, e) => sum + (e.budgetRM || 0), 0),
    [familyHomeHub.events]
  );
  const monthlyCapRM = Math.max(100, familyHomeHub.monthlyHouseholdBudgetRM ?? 1200);
  const budgetPct = Math.min(100, Math.round((totalEventBudgetRM / monthlyCapRM) * 100));

  const canRedeem = availableStars >= goalTarget;

  const handleRedeemGoal = () => {
    if (!canRedeem) return;
    onUpdateFamilyHomeHub((prev) => ({
      ...prev,
      redeemedStars: (prev.redeemedStars ?? 0) + goalTarget,
    }));
  };

  const handleCopyWeeklySummary = async () => {
    const doneChores = (familyHomeHub.chores || []).filter((c) => c.done).length;
    const totalChores = (familyHomeHub.chores || []).length;
    const pendingItems = (familyHomeHub.shopping || []).filter((s) => !s.bought).length;
    const summaryText = [
      'Ringkasan Mingguan MorningGlow',
      `• Kerja rumah selesai: ${doneChores}/${totalChores}`,
      `• Bintang ganjaran anak: ${availableStars}/${goalTarget} (${rewardLabel})`,
      `• Senarai beli-belah tertangguh: ${pendingItems} barang`,
      `• Anggaran majlis vs bajet bulanan: RM ${totalEventBudgetRM.toFixed(0)} / RM ${monthlyCapRM.toFixed(0)}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Star Rewards for Kids */}
      <div className="rounded-3xl bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
              <Star className="w-4 h-4 text-[#D69B3A]" />
              <span>Bintang Ganjaran Anak</span>
            </h3>
            <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A] mt-0.5">
              Bintang dikumpul automatik daripada <strong>Kerja Rumah</strong> yang selesai.
            </p>
          </div>
          <span className="font-mono text-sm font-bold text-[#B67E1E] dark:text-[#F2C97D]">
            {availableStars}/{goalTarget}
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-[#EFE3D1] dark:bg-[#3A3027] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#EE855E] transition-all duration-300"
            style={{ width: `${starPct}%` }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_92px] gap-2">
          <input
            type="text"
            value={rewardLabel}
            onChange={(e) =>
              onUpdateFamilyHomeHub((prev) => ({
                ...prev,
                starRewardLabel: e.target.value,
              }))
            }
            placeholder="Hadiah apabila cukup bintang..."
            className="rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3 py-2 text-xs text-[#3B2E26] dark:text-[#F5EDE4] focus:outline-none focus:ring-2 focus:ring-[#EE855E]/40"
          />
          <input
            type="text"
            inputMode="numeric"
            value={goalDraft !== null ? goalDraft : String(goalTarget)}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
              setGoalDraft(cleaned);
              const parsed = Number(cleaned);
              if (cleaned !== '' && parsed >= 5 && parsed <= 200) {
                onUpdateFamilyHomeHub((prev) => ({ ...prev, starGoalTarget: parsed }));
              }
            }}
            onBlur={() => {
              const parsed = Number(goalDraft ?? goalTarget);
              const next = Number.isFinite(parsed) && parsed > 0 ? Math.max(5, Math.min(200, Math.round(parsed))) : 20;
              onUpdateFamilyHomeHub((prev) => ({ ...prev, starGoalTarget: next }));
              setGoalDraft(null);
            }}
            placeholder="20"
            aria-label="Sasaran bintang"
            className="rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3 py-2 text-xs font-mono text-[#3B2E26] dark:text-[#F5EDE4] focus:outline-none focus:ring-2 focus:ring-[#EE855E]/40"
          />
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
            Jumlah terkumpul sepanjang masa: {earnedStars} bintang
          </span>
          <button
            type="button"
            disabled={!canRedeem}
            onClick={handleRedeemGoal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#4E8577] hover:bg-[#3F7164] disabled:opacity-45 text-white cursor-pointer"
          >
            <Gift className="w-3.5 h-3.5" />
            <span>Tebus Hadiah</span>
          </button>
        </div>
      </div>

      {/* Simple Monthly Household Budget & Share/Print */}
      <div className="rounded-3xl bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#4E8577]" />
              <span>Bajet Rumah &amp; Majlis (RM)</span>
            </h3>
            <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A] mt-0.5">
              Jejak perbelanjaan majlis keluarga berbanding had bulanan.
            </p>
          </div>
          <span className="font-mono text-sm font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
            RM {totalEventBudgetRM.toFixed(0)}
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-[#EFE3D1] dark:bg-[#3A3027] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              budgetPct >= 90 ? 'bg-[#C25D3A]' : 'bg-[#4E8577]'
            }`}
            style={{ width: `${budgetPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
            <span>Had bulanan RM</span>
            <input
              type="text"
              inputMode="numeric"
              value={capDraft !== null ? capDraft : String(monthlyCapRM)}
              onChange={(e) => {
                const cleaned = e.target.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
                setCapDraft(cleaned);
                const parsed = Number(cleaned);
                if (cleaned !== '' && parsed >= 100) {
                  onUpdateFamilyHomeHub((prev) => ({
                    ...prev,
                    monthlyHouseholdBudgetRM: Math.min(100000, parsed),
                  }));
                }
              }}
              onBlur={() => {
                const parsed = Number(capDraft ?? monthlyCapRM);
                const next = Number.isFinite(parsed) && parsed > 0 ? Math.max(100, Math.min(100000, Math.round(parsed))) : 1200;
                onUpdateFamilyHomeHub((prev) => ({ ...prev, monthlyHouseholdBudgetRM: next }));
                setCapDraft(null);
              }}
              placeholder="1200"
              className="w-24 rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-2.5 py-1.5 text-xs font-mono text-[#3B2E26] dark:text-[#F5EDE4] focus:outline-none focus:ring-2 focus:ring-[#4E8577]/40"
            />
          </label>
          <span className="text-xs font-medium text-[#6B5A4E] dark:text-[#B8A89A]">
            {budgetPct}% daripada had digunakan
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopyWeeklySummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#EBDCCB] dark:border-[#3A3027] bg-[#FDF7EE] dark:bg-[#1C1612] text-[#3B2E26] dark:text-[#F5EDE4] cursor-pointer"
          >
            {copiedSummary ? <Check className="w-3.5 h-3.5 text-[#4E8577]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedSummary ? 'Disalin' : 'Salin Ringkasan'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#EBDCCB] dark:border-[#3A3027] bg-[#FDF7EE] dark:bg-[#1C1612] text-[#3B2E26] dark:text-[#F5EDE4] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak</span>
          </button>
        </div>
      </div>
    </section>
  );
}
