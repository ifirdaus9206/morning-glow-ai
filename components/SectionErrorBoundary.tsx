'use client';

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface SectionErrorBoundaryProps {
  sectionName: string;
  children: React.ReactNode;
  resetKey?: string | number;
  compact?: boolean;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export default class SectionErrorBoundary extends React.Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  constructor(props: SectionErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): SectionErrorBoundaryState {
    const raw = error?.message || '';
    const isFirestoreJson = raw.trim().startsWith('{') && raw.includes('"operationType"');
    return {
      hasError: true,
      errorMessage: isFirestoreJson
        ? 'Ralat kebenaran atau sambungan simpanan awan. Sila semak akaun Google anda dan cuba semula.'
        : 'Bahagian ini mengalami gangguan sementara. Data pagi anda masih selamat.',
    };
  }

  componentDidCatch(error: Error) {
    console.error(`[MorningGlow:${this.props.sectionName}]`, error);
  }

  componentDidUpdate(prevProps: SectionErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          className={`rounded-3xl border border-[#E8DAC6] dark:border-[#3A3027] bg-[#FFF9F1] dark:bg-[#231D19] shadow-[0_6px_24px_rgba(92,70,50,0.06)] ${
            this.props.compact ? 'p-5' : 'p-6 sm:p-8'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#FCE7DF] dark:bg-[#3A241E] border border-[#F3C8B8] dark:border-[#59362C] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-[#C25D3A] dark:text-[#F09A7A]" />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-[#7A6A5E] dark:text-[#B8A89A]">
                  Pemulihan Modul · {this.props.sectionName}
                </p>
                <h3 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                  Bahagian ini tidak dapat dimuatkan sebentar tadi
                </h3>
                <p className="text-sm text-[#6B5A4E] dark:text-[#CFC2B6] leading-relaxed">
                  {this.state.errorMessage}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#EE855E] hover:bg-[#DF724A] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Cuba Semula</span>
            </button>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
