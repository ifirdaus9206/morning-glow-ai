'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  Cloud,
  Compass,
  CreditCard,
  Crown,
  ExternalLink,
  Globe,
  Info,
  Layers,
  Loader2,
  LogOut,
  MapPin,
  Moon,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { safeFetchJson } from '@/lib/safeFetch';
import type { User } from 'firebase/auth';
import { SUBSCRIPTION_PLANS } from '@/lib/defaults';
import { GLOBAL_LANGUAGES } from '@/lib/i18n';
import { useI18n } from '@/lib/i18nContext';
import { PWAInstallButton } from './PWAInstallButton';
import type {
  AppLanguage,
  BillingCycle,
  CustomPlanPrices,
  MorningAppState,
  NavSection,
  PlanTier,
  ThemeMode,
} from '@/lib/types';

interface SubscriptionSetupViewProps {
  state: MorningAppState;
  user: User | null;
  calendarConnected: boolean;
  authLoading: boolean;
  cloudSyncStatus: 'tempatan' | 'menyegerak' | 'disimpan' | 'ralat';
  cloudSyncMessage: string | null;
  locationDetecting: boolean;
  themeMode: ThemeMode;
  browserNotifPermission: NotificationPermission | 'unsupported';
  browserNotifEnabled: boolean;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onToggleBrowserNotifications: () => Promise<void>;
  onOpenOnboarding: () => void;
  onNavigateSection: (section: NavSection) => void;
  onDetectCurrentLocation: () => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onSelectPlan: (tier: PlanTier) => void;
  onUpdateCustomPlanPrices: (prices: CustomPlanPrices) => void;
  onChangeLanguage: (lang: AppLanguage) => void;
  onSaveProfileData: (payload: {
    userName: string;
    origin: string;
    destination: string;
    arrivalTime: string;
    bedTime: string;
    firstCommitment: string;
    goal: string;
    breakfastBudgetRM: number;
    breakfastIngredients: string;
    outfitActivity: string;
  }) => void;
  onManualCloudSave: () => Promise<void>;
  onResetWorkspace: () => void;
  onLoadDemoSample: () => void;
  paymentBanner?: { type: 'success' | 'pending' | 'error'; message: string } | null;
  onDismissPaymentBanner?: () => void;
}

type SettingsTab = 'pelan' | 'profil' | 'akaun';

export default function SubscriptionSetupView({
  state,
  user,
  calendarConnected,
  authLoading,
  cloudSyncStatus,
  cloudSyncMessage,
  locationDetecting,
  themeMode,
  browserNotifPermission,
  browserNotifEnabled,
  onChangeThemeMode,
  onToggleBrowserNotifications,
  onOpenOnboarding,
  onNavigateSection,
  onDetectCurrentLocation,
  onSignInGoogle,
  onSignOutGoogle,
  onSelectPlan,
  onChangeLanguage,
  onSaveProfileData,
  onManualCloudSave,
  onResetWorkspace,
  onLoadDemoSample,
  paymentBanner = null,
  onDismissPaymentBanner,
}: SubscriptionSetupViewProps) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<SettingsTab>('pelan');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    state.customPlanPrices?.billingCycle ?? 'tahunan'
  );

  // ToyyibPay & AdSense optional readiness status (runs cleanly without errors when unconfigured)
  const [toyyibPayStatus, setToyyibPayStatus] = useState<{
    checked: boolean;
    configured: boolean;
    sandbox: boolean;
  }>({ checked: false, configured: false, sandbox: true });

  const adSenseConfigured = Boolean(
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT && process.env.NEXT_PUBLIC_ADSENSE_SLOT
  );

  useEffect(() => {
    let active = true;
    void safeFetchJson<{ configured?: boolean; sandbox?: boolean }>(
      '/api/payments/toyyibpay/status',
      { cache: 'no-store' },
      8000
    ).then(({ ok, data }) => {
      if (!active) return;
      setToyyibPayStatus({
        checked: true,
        configured: Boolean(ok && data?.configured),
        sandbox: data?.sandbox !== false,
      });
    });
    return () => {
      active = false;
    };
  }, []);

  // ToyyibPay checkout modal state
  const [checkoutPlan, setCheckoutPlan] = useState<'peribadi' | 'keluarga' | null>(null);
  const [checkoutName, setCheckoutName] = useState('');
  const [checkoutEmail, setCheckoutEmail] = useState('');
  const [checkoutPhone, setCheckoutPhone] = useState('');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutUnconfigured, setCheckoutUnconfigured] = useState(false);
  const [checkoutBill, setCheckoutBill] = useState<{
    billCode: string;
    billUrl: string;
    amountRM: number;
    sandbox: boolean;
  } | null>(null);

  const openToyyibPayCheckout = (tier: 'peribadi' | 'keluarga') => {
    setCheckoutPlan(tier);
    setCheckoutName(user?.displayName || state.userName || '');
    setCheckoutEmail(user?.email || '');
    setCheckoutError(null);
    setCheckoutUnconfigured(toyyibPayStatus.checked && !toyyibPayStatus.configured);
    setCheckoutBill(null);
  };

  const handleCreateToyyibPayBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;
    setCheckoutLoading(true);
    setCheckoutError(null);
    setCheckoutUnconfigured(false);
    setCheckoutBill(null);
    try {
      const result = await safeFetchJson<{
        configured?: boolean;
        sandbox?: boolean;
        billCode?: string;
        billUrl?: string;
        amountRM?: number;
        error?: string;
      }>(
        '/api/payments/toyyibpay/create-bill',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            planTier: checkoutPlan,
            billingCycle,
            customerName: checkoutName.trim(),
            customerEmail: checkoutEmail.trim(),
            customerPhone: checkoutPhone.trim(),
          }),
        },
        15000
      );
      if (!result.ok) {
        if (result.data?.configured === false) {
          setCheckoutUnconfigured(true);
          setToyyibPayStatus((prev) => ({ ...prev, checked: true, configured: false }));
          return;
        }
        setCheckoutError(result.error || 'Gagal menyediakan bil pembayaran ToyyibPay.');
        return;
      }
      if (result.data?.billCode && result.data?.billUrl) {
        setCheckoutBill({
          billCode: result.data.billCode,
          billUrl: result.data.billUrl,
          amountRM: Number(result.data.amountRM) || 0,
          sandbox: Boolean(result.data.sandbox),
        });
      }
    } finally {
      setCheckoutLoading(false);
    }
  };

  // Profile form state
  const [userName, setUserName] = useState(state.userName);
  const [originDraft, setOriginDraft] = useState<string | null>(null);
  const origin = originDraft ?? state.departure.origin;
  const [destination, setDestination] = useState(state.departure.destination);
  const [arrivalTime, setArrivalTime] = useState(state.departure.arrivalTime);
  const [bedTime, setBedTime] = useState(state.energy.bedTime);
  const [firstCommitment, setFirstCommitment] = useState(state.energy.firstCommitment);
  const [goal, setGoal] = useState(state.motivation.goal);
  const [breakfastBudgetRM, setBreakfastBudgetRM] = useState(
    state.breakfastBudgetRM > 0 ? String(state.breakfastBudgetRM) : ''
  );
  const [breakfastIngredients, setBreakfastIngredients] = useState(state.breakfastIngredients);
  const [outfitActivity, setOutfitActivity] = useState(state.outfitActivity);
  const [profileSaved, setProfileSaved] = useState(false);

  const [manualSaving, setManualSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const activeLanguageLabel = useMemo(() => {
    const found = GLOBAL_LANGUAGES.find((l) => l.code === state.language);
    return found ? found.nativeName : 'Bahasa Melayu';
  }, [state.language]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfileData({
      userName: userName.trim(),
      origin: origin.trim(),
      destination: destination.trim(),
      arrivalTime,
      bedTime,
      firstCommitment,
      goal: goal.trim(),
      breakfastBudgetRM: Number(breakfastBudgetRM) || 10,
      breakfastIngredients: breakfastIngredients.trim(),
      outfitActivity: outfitActivity.trim(),
    });
    setOriginDraft(null);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2600);
  };

  const handleManualCloudSave = async () => {
    setManualSaving(true);
    try {
      await onManualCloudSave();
    } finally {
      setManualSaving(false);
    }
  };

  const subTabs: Array<{ id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'pelan', label: 'Pelan', icon: Crown },
    { id: 'profil', label: 'Profil & Lokasi', icon: MapPin },
    { id: 'akaun', label: 'Paparan & Akaun', icon: Globe },
  ];

  const comparisonRows = [
    { label: 'Iklan Google', values: ['8 / hari', '0 Iklan', '0 Iklan'] },
    { label: 'Panggilan AI Harian', values: ['3 / hari', '25 / hari', '60 / hari (kongsi)'] },
    { label: 'Deep Research AI', values: ['—', '5 / bulan', '12 / bulan'] },
    { label: 'Bilangan Ahli', values: ['1 akaun', '1 akaun', 'Hingga 6 ahli'] },
    { label: 'Diagnosis Foto Rumah', values: ['—', '—', '5 / bulan'] },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header + 3 Clean Sub-Tabs */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
            {t.nav.pelan_tetapan.label}
          </h1>
          <p className="text-sm text-[#6B5A4E] dark:text-[#B8A89A] mt-1">
            Pilih pelan yang sesuai, kemas kini rutin harian anda dan urus sandaran akaun.
          </p>
        </div>

        <nav
          aria-label="Sub-menu tetapan"
          className="inline-flex rounded-2xl p-1 bg-[#F5ECDE] dark:bg-[#1B1511] border border-[#EBDCCB] dark:border-[#3A3027] self-start"
        >
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#FFF9F1] dark:bg-[#2E251D] text-[#3B2E26] dark:text-[#F5EDE4] shadow-sm'
                    : 'text-[#6B5A4E] dark:text-[#B8A89A] hover:text-[#3B2E26] dark:hover:text-[#F5EDE4]'
                }`}
              >
                <Icon className="w-4 h-4 text-[#EE855E]" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* SUB-TAB 1: PELAN (Clean customer-facing pricing only) */}
      {activeTab === 'pelan' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-3xl bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] px-5 py-4">
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                Pilih Kitaran Langganan
              </p>
              <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                Langganan tahunan memberi penjimatan sehingga 20% berbanding bayaran bulanan.
              </p>
            </div>

            <div className="inline-flex rounded-xl p-1 bg-[#F5ECDE] dark:bg-[#1B1511] border border-[#EBDCCB] dark:border-[#3A3027] self-start">
              <button
                type="button"
                onClick={() => setBillingCycle('tahunan')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  billingCycle === 'tahunan'
                    ? 'bg-[#EE855E] text-white'
                    : 'text-[#6B5A4E] dark:text-[#B8A89A]'
                }`}
              >
                Tahunan (Jimat 20%)
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('bulanan')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  billingCycle === 'bulanan'
                    ? 'bg-[#FFF9F1] dark:bg-[#2E251D] text-[#3B2E26] dark:text-[#F5EDE4] shadow-sm'
                    : 'text-[#6B5A4E] dark:text-[#B8A89A]'
                }`}
              >
                Bulanan
              </button>
            </div>
          </div>

          {paymentBanner && (
            <div
              className={`rounded-2xl border px-4 py-3 flex items-start justify-between gap-3 text-sm ${
                paymentBanner.type === 'success'
                  ? 'bg-[#DFEAD9] dark:bg-[#1E2E22] border-[#BBD4B3] dark:border-[#37553E] text-[#284831] dark:text-[#A9DFBA]'
                  : paymentBanner.type === 'pending'
                    ? 'bg-[#FCE7B8]/70 dark:bg-[#3A2E1E] border-[#E7C67A] dark:border-[#5D4B26] text-[#6B4A14] dark:text-[#F2C97D]'
                    : 'bg-[#FDF1EE] dark:bg-[#35201C] border-[#ECC5BC] dark:border-[#5B322A] text-[#8A362C] dark:text-[#F49E92]'
              }`}
            >
              <p className="font-medium leading-relaxed">{paymentBanner.message}</p>
              {onDismissPaymentBanner && (
                <button
                  type="button"
                  onClick={onDismissPaymentBanner}
                  aria-label="Tutup notis bayaran"
                  className="p-1 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* 3 Balanced Plan Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
            {SUBSCRIPTION_PLANS.map((plan) => {
              const isCurrent = state.planTier === plan.id;
              const isPro = plan.id === 'peribadi';
              const isFamily = plan.id === 'keluarga';
              const monthlyAmount =
                plan.id === 'percuma'
                  ? 0
                  : billingCycle === 'tahunan'
                    ? plan.annualMonthlyRM
                    : plan.priceRM;
              const formattedPrice =
                monthlyAmount === 0
                  ? 'RM 0'
                  : Number.isInteger(monthlyAmount)
                    ? `RM ${monthlyAmount}`
                    : `RM ${monthlyAmount.toFixed(2)}`;

              return (
                <article
                  key={plan.id}
                  className={`rounded-3xl p-6 flex flex-col justify-between border transition-colors ${
                    isPro
                      ? 'bg-[#FFF7F2] dark:bg-[#2B201A] border-[#EE855E] shadow-[0_8px_24px_rgba(238,133,94,0.12)]'
                      : 'bg-[#FFF9F1] dark:bg-[#231C16] border-[#EFE3D1] dark:border-[#3A3027]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="font-display text-xl font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
                          {isFamily ? (
                            <Users className="w-5 h-5 text-[#C87628]" />
                          ) : isPro ? (
                            <Sparkles className="w-5 h-5 text-[#EE855E]" />
                          ) : (
                            <Crown className="w-5 h-5 text-[#4E8577]" />
                          )}
                          <span>{plan.name}</span>
                        </h2>
                        <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A] mt-1 leading-relaxed">
                          {plan.description}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#EFE3D1] dark:border-[#3A3027]">
                      <div className="sidebar-profile p-3 rounded-lg transition-colors">
                        <span className="text-gray-900 dark:text-gray-100 font-semibold">
                          Tetapkan Nama
                        </span>
                        <span className="text-gray-600 dark:text-gray-300 text-sm block">
                          Pelan Biasa (RM 0)
                        </span>
                      </div>
                      </div>
                      <p className="text-xs text-[#4E8577] dark:text-[#86C3B4] font-medium mt-1 min-h-[18px]">
                        {plan.id === 'percuma'
                          ? 'Percuma selamanya dengan 8 iklan ringan/hari'
                          : billingCycle === 'tahunan'
                            ? `RM ${plan.annualTotalRM}/tahun · Jimat RM ${plan.annualSavingsRM.toFixed(plan.annualSavingsRM % 1 === 0 ? 0 : 2)}/thn`
                            : `Atau RM ${plan.annualMonthlyRM}/bln dengan langganan tahunan`}
                      </p>
                    </div>

                    <ul className="space-y-2.5 pt-2">
                      {plan.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2.5 text-xs sm:text-sm text-[#4D3E33] dark:text-[#DDD0C4]"
                        >
                          <Check className="w-4 h-4 text-[#4E8577] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-6">
                    <button
                      type="button"
                      onClick={() => {
                        if (plan.id === 'percuma') {
                          onSelectPlan('percuma');
                        } else if (!isCurrent) {
                          openToyyibPayCheckout(plan.id);
                        }
                      }}
                      className={`w-full py-3 rounded-2xl text-sm font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-2 ${
                        isCurrent
                          ? 'bg-[#DFEAD9] dark:bg-[#233429] text-[#2D4D37] dark:text-[#A9DFBA] border border-[#BFD5B8] dark:border-[#395B44]'
                          : isPro
                            ? 'bg-[#EE855E] hover:bg-[#DF724A] text-white'
                            : 'bg-[#3B2E26] hover:bg-[#2A201A] dark:bg-[#F5EDE4] dark:hover:bg-white text-white dark:text-[#231C16]'
                      }`}
                    >
                      {!isCurrent && plan.id !== 'percuma' && <CreditCard className="w-4 h-4" />}
                      <span>
                        {isCurrent
                          ? 'Pelan Aktif Sekarang'
                          : plan.id === 'percuma'
                            ? 'Tukar ke Pelan Biasa'
                            : `Bayar Pelan ${plan.name} (FPX)`}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* ToyyibPay (FPX Malaysia) Checkout Modal */}
          {checkoutPlan && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="tp-checkout-title"
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            >
              <div className="w-full max-w-md rounded-3xl bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] p-6 shadow-2xl space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3
                      id="tp-checkout-title"
                      className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2"
                    >
                      <CreditCard className="w-5 h-5 text-[#EE855E]" />
                      <span>
                        Bayar Pelan {checkoutPlan === 'keluarga' ? 'Keluarga' : 'Pro'} (ToyyibPay)
                      </span>
                    </h3>
                    <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A] mt-0.5">
                      {billingCycle === 'tahunan' ? 'Langganan Tahunan' : 'Langganan Bulanan'} · RM{' '}
                      {(
                        SUBSCRIPTION_PLANS.find((p) => p.id === checkoutPlan)?.[
                          billingCycle === 'tahunan' ? 'annualTotalRM' : 'priceRM'
                        ] ?? 0
                      ).toFixed(2)}{' '}
                      (FPX / Kad)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCheckoutPlan(null)}
                    aria-label="Tutup borang bayaran"
                    className="p-1.5 rounded-xl text-[#7A6A5E] hover:bg-[#F3E9DB] dark:hover:bg-[#332820] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {checkoutBill ? (
                  <div className="rounded-2xl bg-[#DFEAD9]/80 dark:bg-[#1E2E22] border border-[#BFD5B8] dark:border-[#395B44] p-4 space-y-3">
                    <p className="text-sm font-semibold text-[#284831] dark:text-[#A9DFBA]">
                      Bil ToyyibPay siap dijana! ({checkoutBill.billCode})
                    </p>
                    <p className="text-xs text-[#35553A] dark:text-[#CBEAD3] leading-relaxed">
                      Jumlah: <strong>RM {checkoutBill.amountRM.toFixed(2)}</strong>
                      {checkoutBill.sandbox ? ' · Mod Sandbox Ujian' : ''}. Selepas bayaran selesai,
                      anda akan dibawa pulang ke aplikasi untuk pengesahan automatik.
                    </p>
                    <a
                      href={checkoutBill.billUrl}
                      target="_top"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] py-3 px-4 rounded-2xl bg-[#EE855E] hover:bg-[#DF724A] text-white text-sm font-semibold transition-colors"
                    >
                      <span>Teruskan ke Halaman ToyyibPay</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                ) : checkoutUnconfigured ? (
                  <div className="rounded-2xl bg-[#FAF2E6] dark:bg-[#2B221B] border border-[#E6D8C6] dark:border-[#443830] p-4 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <Info className="w-4 h-4 text-[#C87628] dark:text-[#F2C97D] mt-0.5 shrink-0" />
                      <div className="space-y-1.5 text-xs text-[#5A4B40] dark:text-[#D4C5B9] leading-relaxed">
                        <p className="text-sm font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                          Panduan Ringkas Aktifkan ToyyibPay
                        </p>
                        <p>
                          Gerbang bayaran ToyyibPay belum diisi kuncinya lagi. Aplikasi tetap
                          berjalan normal tanpa ralat. Untuk mengaktifkan bayaran FPX sebenar:
                        </p>
                        <ol className="list-decimal list-inside space-y-1">
                          <li>
                            Buka <strong>Settings → Secrets</strong> pada AI Studio.
                          </li>
                          <li>
                            Tambah <code>TOYYIBPAY_SECRET_KEY</code> &amp;{' '}
                            <code>TOYYIBPAY_CATEGORY_CODE</code> daripada akaun ToyyibPay anda.
                          </li>
                          <li>
                            Tetapkan <code>TOYYIBPAY_SANDBOX=false</code> apabila sedia menerima
                            bayaran sebenar.
                          </li>
                        </ol>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCheckoutPlan(null)}
                      className="w-full inline-flex items-center justify-center min-h-[44px] py-2.5 px-4 rounded-xl bg-[#3B2E26] dark:bg-[#F5EDE4] text-white dark:text-[#231C16] text-sm font-semibold cursor-pointer"
                    >
                      Faham, Tutup
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleCreateToyyibPayBill} className="space-y-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                        Nama Pembayar
                      </span>
                      <input
                        type="text"
                        required
                        value={checkoutName}
                        onChange={(e) => setCheckoutName(e.target.value)}
                        placeholder="Nama penuh anda"
                        className="w-full rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2.5 text-sm text-[#3B2E26] dark:text-[#F5EDE4]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                        E-mel Resit
                      </span>
                      <input
                        type="email"
                        required
                        value={checkoutEmail}
                        onChange={(e) => setCheckoutEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="w-full rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2.5 text-sm text-[#3B2E26] dark:text-[#F5EDE4]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                        No. Telefon (Pilihan)
                      </span>
                      <input
                        type="tel"
                        value={checkoutPhone}
                        onChange={(e) => setCheckoutPhone(e.target.value)}
                        placeholder="0123456789"
                        className="w-full rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2.5 text-sm text-[#3B2E26] dark:text-[#F5EDE4]"
                      />
                    </label>

                    {checkoutError && (
                      <div className="rounded-xl bg-[#FDF1EE] dark:bg-[#35201C] border border-[#ECC5BC] dark:border-[#5B322A] p-3 text-xs text-[#8A362C] dark:text-[#F49E92] space-y-1 leading-relaxed">
                        <p className="font-semibold">{checkoutError}</p>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={checkoutLoading}
                      className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] py-3 px-4 rounded-2xl bg-[#EE855E] hover:bg-[#DF724A] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      {checkoutLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-4 h-4" />
                      )}
                      <span>
                        {checkoutLoading ? 'Menjana bil ToyyibPay...' : 'Jana Bil ToyyibPay (FPX)'}
                      </span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* Crisp 5-Row Feature Comparison Matrix */}
          <section className="rounded-3xl bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EFE3D1] dark:border-[#3A3027]">
              <h3 className="text-sm sm:text-base font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                Perbandingan Ringkas Pelan
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#EFE3D1] dark:border-[#3A3027] text-[#6B5A4E] dark:text-[#B8A89A]">
                    <th className="py-3 px-5 font-semibold">Ciri Utama</th>
                    <th className="py-3 px-4 font-semibold text-center">Biasa</th>
                    <th className="py-3 px-4 font-semibold text-center text-[#C25D3A] dark:text-[#F09A7B]">
                      Pro
                    </th>
                    <th className="py-3 px-4 font-semibold text-center">Keluarga</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE3D1] dark:divide-[#3A3027]">
                  {comparisonRows.map((row) => (
                    <tr key={row.label}>
                      <td className="py-3 px-5 font-medium text-[#3B2E26] dark:text-[#F5EDE4]">
                        {row.label}
                      </td>
                      <td className="py-3 px-4 text-center text-[#6B5A4E] dark:text-[#B8A89A] font-mono">
                        {row.values[0]}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-[#3B2E26] dark:text-[#F5EDE4] font-mono">
                        {row.values[1]}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-[#3F7164] dark:text-[#86C3B4] font-mono">
                        {row.values[2]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 2: PROFIL & LOKASI (Clean 2-column form) */}
      {activeTab === 'profil' && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-3xl bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EFE3D1] dark:border-[#3A3027]">
            <div>
              <h2 className="text-base font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                Profil &amp; Rutin Lokasi
              </h2>
              <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                Digunakan untuk jadual bangun 90 minit, anggaran trafik dan cuaca harian anda.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onDetectCurrentLocation()}
              disabled={locationDetecting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#4E8577] hover:bg-[#3F7164] text-white cursor-pointer disabled:opacity-50"
            >
              {locationDetecting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Compass className="w-3.5 h-3.5" />
              )}
              <span>Kesan GPS Semasa</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                Nama Panggilan
              </span>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Contoh: Firdaus"
                className="w-full rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2.5 text-sm text-[#3B2E26] dark:text-[#F5EDE4]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                Matlamat Utama Harian
              </span>
              <input
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="Contoh: Fokus tenang & pulang tepat masa"
                className="w-full rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2.5 text-sm text-[#3B2E26] dark:text-[#F5EDE4]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                Lokasi Asal (Rumah)
              </span>
              <input
                type="text"
                value={origin}
                onChange={(e) => setOriginDraft(e.target.value)}
                placeholder="Contoh: Bukit Mertajam, Pulau Pinang"
                className="w-full rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2.5 text-sm text-[#3B2E26] dark:text-[#F5EDE4]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                Destinasi Utama
              </span>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Contoh: Pejabat / Sekolah"
                className="w-full rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2.5 text-sm text-[#3B2E26] dark:text-[#F5EDE4]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                Sasaran Tiba
              </span>
              <input
                type="time"
                value={arrivalTime}
                onChange={(e) => setArrivalTime(e.target.value)}
                className="w-full rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2.5 text-sm font-mono text-[#3B2E26] dark:text-[#F5EDE4]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                Komitmen Pertama Pagi
              </span>
              <input
                type="time"
                value={firstCommitment}
                onChange={(e) => setFirstCommitment(e.target.value)}
                className="w-full rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2.5 text-sm font-mono text-[#3B2E26] dark:text-[#F5EDE4]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                Waktu Tidur Biasa
              </span>
              <input
                type="time"
                value={bedTime}
                onChange={(e) => setBedTime(e.target.value)}
                className="w-full rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2.5 text-sm font-mono text-[#3B2E26] dark:text-[#F5EDE4]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                Bajet Sarapan Harian (RM)
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={breakfastBudgetRM}
                onChange={(e) =>
                  setBreakfastBudgetRM(e.target.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, ''))
                }
                placeholder="10"
                className="w-full rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2.5 text-sm font-mono text-[#3B2E26] dark:text-[#F5EDE4]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                Bahan Dapur Biasa
              </span>
              <input
                type="text"
                value={breakfastIngredients}
                onChange={(e) => setBreakfastIngredients(e.target.value)}
                placeholder="Telur, roti, oat, susu..."
                className="w-full rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2.5 text-sm text-[#3B2E26] dark:text-[#F5EDE4]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
                Aktiviti / Kod Pakaian
              </span>
              <input
                type="text"
                value={outfitActivity}
                onChange={(e) => setOutfitActivity(e.target.value)}
                placeholder="Pejabat kasual, mesyuarat luar..."
                className="w-full rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2.5 text-sm text-[#3B2E26] dark:text-[#F5EDE4]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EFE3D1] dark:border-[#3A3027]">
            <span className="text-xs font-medium text-[#3F7164] dark:text-[#86C3B4]">
              {profileSaved ? 'Profil & lokasi berjaya disimpan.' : ''}
            </span>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#EE855E] hover:bg-[#DF724A] text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Profil</span>
            </button>
          </div>
        </form>
      )}

      {/* SUB-TAB 3: PAPARAN & AKAUN (Hairline-divided rows) */}
      {activeTab === 'akaun' && (
        <section className="rounded-3xl bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] divide-y divide-[#EFE3D1] dark:divide-[#3A3027]">
          {/* Language */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Globe className="w-5 h-5 text-[#EE855E] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold text-[#3B2E26] dark:text-[#F5EDE4]">Bahasa Aplikasi</p>
                <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                  Semasa: {activeLanguageLabel}
                </p>
              </div>
            </div>
            <select
              value={state.language}
              onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
              className="rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3.5 py-2 text-sm text-[#3B2E26] dark:text-[#F5EDE4]"
            >
              {GLOBAL_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.shortCode} · {lang.nativeName}
                </option>
              ))}
            </select>
          </div>

          {/* Theme Mode */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Sun className="w-5 h-5 text-[#D69B3A] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold text-[#3B2E26] dark:text-[#F5EDE4]">Tema Paparan</p>
                <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                  Tukar mod cerah, gelap atau ikut waktu peranti.
                </p>
              </div>
            </div>
            <div className="inline-flex rounded-xl p-1 bg-[#F5ECDE] dark:bg-[#1B1511] border border-[#EBDCCB] dark:border-[#3A3027] self-start">
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: 'light', label: 'Cerah' },
                  { id: 'dark', label: 'Gelap' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeThemeMode(m.id)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                    themeMode === m.id
                      ? 'bg-[#FFF9F1] dark:bg-[#2E251D] text-[#3B2E26] dark:text-[#F5EDE4] shadow-sm'
                      : 'text-[#6B5A4E] dark:text-[#B8A89A]'
                  }`}
                >
                  {m.id === 'dark' ? <Moon className="w-3.5 h-3.5" /> : null}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Notifications */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Bell className="w-5 h-5 text-[#4E8577] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                  Notifikasi Peranti
                </p>
                <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                  {browserNotifPermission === 'unsupported'
                    ? 'Pelayar ini tidak menyokong notifikasi.'
                    : browserNotifEnabled
                      ? 'Aktif untuk peringatan 30 minit sebelum aktiviti.'
                      : 'Aktifkan supaya jadual pagi tidak terlepas.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void onToggleBrowserNotifications()}
              disabled={browserNotifPermission === 'unsupported'}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] text-[#3B2E26] dark:text-[#F5EDE4] cursor-pointer disabled:opacity-50 self-start"
            >
              {browserNotifEnabled ? 'Notifikasi Aktif' : 'Aktifkan Notifikasi'}
            </button>
          </div>

          {/* PWA Install & Blueprint */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Smartphone className="w-5 h-5 text-[#6A8FA9] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                  Pasang Aplikasi &amp; Panduan
                </p>
                <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                  Akses pantas terus dari skrin utama dengan pintasan Pagi, Jadual &amp; Keluarga.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PWAInstallButton />
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] text-[#3B2E26] dark:text-[#F5EDE4] cursor-pointer"
              >
                <span>Buka Panduan Mula</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('rangka_kerja')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] text-[#3B2E26] dark:text-[#F5EDE4] cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Pelan Kerja</span>
              </button>
            </div>
          </div>

          {/* Google Account & Cloud Backup */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Cloud className="w-5 h-5 text-[#4285F4] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                  Akaun Google &amp; Simpanan Awan
                </p>
                <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                  {user
                    ? `${user.email || user.displayName} · Kalendar: ${calendarConnected ? 'Disambung' : 'Belum'} · Status: ${cloudSyncStatus}`
                    : 'Log masuk untuk sandaran awan dan segerak Google Calendar.'}
                </p>
                {cloudSyncMessage && (
                  <p
                    className={`text-xs mt-0.5 ${
                      cloudSyncStatus === 'ralat'
                        ? 'text-[#B24737] dark:text-[#F49E92] font-medium'
                        : 'text-[#3F7164] dark:text-[#86C3B4]'
                    }`}
                  >
                    {cloudSyncMessage}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {user ? (
                <>
                  <button
                    type="button"
                    disabled={manualSaving}
                    onClick={() => void handleManualCloudSave()}
                    className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                      cloudSyncStatus === 'ralat'
                        ? 'bg-[#EE855E] hover:bg-[#DF724A]'
                        : 'bg-[#4E8577] hover:bg-[#3F7164]'
                    }`}
                  >
                    {manualSaving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : cloudSyncStatus === 'ralat' ? (
                      <RefreshCw className="w-3.5 h-3.5" />
                    ) : (
                      <Calendar className="w-3.5 h-3.5" />
                    )}
                    <span>{cloudSyncStatus === 'ralat' ? 'Cuba Semula Segerak' : 'Simpan Awan'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onSignOutGoogle()}
                    disabled={authLoading}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] text-[#6B5A4E] dark:text-[#B8A89A] cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Keluar</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => void onSignInGoogle()}
                  disabled={authLoading}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold bg-[#3B2E26] dark:bg-[#F5EDE4] text-white dark:text-[#231C16] cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4 text-[#4285F4]" />
                  <span>Log Masuk Google</span>
                </button>
              )}
            </div>
          </div>

          {/* Optional Integrations Status (ToyyibPay & Google AdSense) */}
          <div className="p-5 space-y-2.5">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-[#C87628] dark:text-[#F2C97D] mt-0.5 shrink-0" />
              <div className="space-y-1.5 min-w-0">
                <p className="text-sm font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                  Status Integrasi Pilihan (Pembayaran &amp; Iklan)
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                  <span>
                    ToyyibPay (FPX):{' '}
                    <strong className="text-[#3B2E26] dark:text-[#F5EDE4]">
                      {toyyibPayStatus.configured
                        ? toyyibPayStatus.sandbox
                          ? 'Aktif (Sandbox)'
                          : 'Aktif (Live)'
                        : 'Menunggu kunci di Settings → Secrets'}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Google AdSense:{' '}
                    <strong className="text-[#3B2E26] dark:text-[#F5EDE4]">
                      {adSenseConfigured
                        ? 'Aktif (Pelan Biasa)'
                        : 'Pilihan · Berjalan normal tanpa iklan luaran'}
                    </strong>
                  </span>
                </div>
                {(!toyyibPayStatus.configured || !adSenseConfigured) && (
                  <p className="text-xs text-[#7A6A5E] dark:text-[#A99A8D] leading-relaxed">
                    Ciri pilihan yang belum diisi kuncinya tidak menjejaskan fungsi aplikasi. Anda
                    boleh mengisinya bila-bila masa melalui panel <strong>Settings → Secrets</strong>.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Data Actions */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <RotateCcw className="w-5 h-5 text-[#9E3F34] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                  Pengurusan Data Tempatan
                </p>
                <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                  Muatkan contoh pantas untuk mencuba ciri atau kosongkan semula ruang kerja.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onLoadDemoSample}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] text-[#3B2E26] dark:text-[#F5EDE4] cursor-pointer"
              >
                Muat Data Contoh
              </button>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#F0C2BA] dark:border-[#6B332C] bg-[#FDF1EE] dark:bg-[#3A1E1B] text-[#9E3F34] dark:text-[#F5B0A6] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Tetap Semula</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetWorkspace();
                      setConfirmReset(false);
                    }}
                    className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#9E3F34] text-white cursor-pointer"
                  >
                    Sahkan Padam
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 rounded-xl text-xs font-semibold border border-[#EBDCCB] dark:border-[#3A3027] text-[#6B5A4E] dark:text-[#B8A89A] cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Privacy & Account Deletion (Google Play Data Safety) */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-[#2E7D5E] dark:text-[#6EE7B7] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                  Privasi &amp; Pemadaman Akaun (Google Play)
                </p>
                <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                  Semak Dasar Privasi, Terma Penggunaan, atau padam akaun &amp; data anda secara kekal.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/privacy"
                className="inline-flex items-center justify-center min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] text-[#3B2E26] dark:text-[#F5EDE4] hover:opacity-90"
              >
                Dasar Privasi
              </a>
              <a
                href="/terms"
                className="inline-flex items-center justify-center min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] text-[#3B2E26] dark:text-[#F5EDE4] hover:opacity-90"
              >
                Terma
              </a>
              <a
                href="/delete-account"
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#F0C2BA] dark:border-[#6B332C] bg-[#FDF1EE] dark:bg-[#3A1E1B] text-[#9E3F34] dark:text-[#F5B0A6] hover:opacity-90"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Padam Akaun &amp; Data</span>
              </a>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
