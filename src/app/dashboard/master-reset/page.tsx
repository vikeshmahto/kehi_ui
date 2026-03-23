'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle, Lock, Eye, EyeOff, Loader2,
  ShieldOff, ShieldCheck, ArrowLeft, XCircle,
} from 'lucide-react';
import { apiClient, getStoredBusinessId } from '@/lib/api';

type Step = 'warning' | 'password';

// What gets reset vs protected – kept in one place for easy editing
const RESET_ITEMS = [
  'AI configuration & prompts',
  'Business profile & industry',
  'Automations & triggers',
  'Intake form mappings',
  'Conversation flows & logic',
  'Custom templates',
  'Follow-up sequences',
  'Knowledge base content',
  'Tags, segments & labels',
  'Services & departments',
  'Escalation & retry rules',
  'Holidays & compliance rules',
  'Integrations & ring groups',
  'Waitlist & link tracking',
];

const PROTECTED_ITEMS = [
  'Email & password',
  'Twilio phone number',
  'Account billing & plan',
  'Call logs & analytics',
  'Clients records',
  'Usage credits',
];

export default function MasterResetPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('warning');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleReset = async () => {
    if (!password) {
      setError('Password is required to confirm this action.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const businessId = getStoredBusinessId();
      if (!businessId) throw new Error('Could not determine your business ID. Please re-login.');

      await apiClient.post(`/businesses/${businessId}/master-reset`, {
        confirm: true,
        password,
      });

      // Flag for profile page so it shows the setup guard
      localStorage.setItem('post_reset', 'true');
      // Go straight to profile — no intermediate success screen
      router.push('/dashboard/profile');
    } catch (err: any) {
      const msg =
        err?.response?.data?.error ||
        err?.message ||
        'Reset failed. Please try again.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // ── Password step ───────────────────────────────────────────────────────────
  if (step === 'password') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-200 dark:border-slate-800 p-10">
          {/* Header */}
          <div className="flex justify-center mb-8">
            <div className="w-20 h-20 rounded-3xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center border border-blue-100 dark:border-blue-500/20 shadow-inner">
              <Lock className="w-10 h-10 text-blue-600" />
            </div>
          </div>

          <div className="text-center space-y-3 mb-8">
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Confirm Your Identity
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
              Enter your account password to authorize the reset.
              This is your final confirmation.
            </p>
          </div>

          {/* Password input */}
          <div className="space-y-4 mb-8">
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Account password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') handleReset(); }}
                autoFocus
                className={`w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border ${error ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'
                  } rounded-2xl outline-none text-slate-900 dark:text-white font-bold transition-all placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm font-bold text-red-500 bg-red-50 dark:bg-red-500/10 rounded-xl px-4 py-3 border border-red-100 dark:border-red-500/20">
                <XCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => { setStep('warning'); setPassword(''); setError(''); }}
              disabled={isLoading}
              className="flex-1 px-8 py-4 rounded-2xl text-sm font-black border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-50"
            >
              BACK
            </button>
            <button
              onClick={handleReset}
              disabled={!password || isLoading}
              className="flex-1 px-8 py-4 rounded-2xl text-sm font-black bg-red-600 text-white shadow-lg shadow-red-500/20 hover:bg-red-700 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  RESETTING...
                </>
              ) : (
                'CONFIRM RESET'
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Warning / overview step ─────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
      <div className="w-full max-w-2xl space-y-6">

        {/* Back link */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {/* Main card */}
        <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">

          {/* Red top banner */}
          <div className="bg-gradient-to-r from-red-600 to-rose-600 px-8 py-7 flex items-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center flex-shrink-0 border border-white/20">
              <AlertTriangle className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight">
                Master Reset
              </h1>
              <p className="text-red-100 text-sm font-medium mt-0.5">
                This will restore your AI receptionist to a factory-fresh state.
              </p>
            </div>
          </div>

          <div className="p-8 md:p-10 space-y-8">

            {/* Two-column: what resets vs what's safe */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* Will be reset */}
              <div className="bg-red-50 dark:bg-red-500/10 rounded-2xl p-5 border border-red-100 dark:border-red-500/20">
                <div className="flex items-center gap-2 mb-4">
                  <ShieldOff className="w-4 h-4 text-red-500" />
                  <p className="text-xs font-black text-red-500 uppercase tracking-widest">
                    Will be reset
                  </p>
                </div>
                <ul className="space-y-2.5">
                  {RESET_ITEMS.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 flex-shrink-0 shadow-[0_0_6px_rgba(239,68,68,0.5)]" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Will NOT be reset */}
              <div className="bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl p-5 border border-emerald-100 dark:border-emerald-500/20">
                <div className="flex items-center gap-2 mb-4">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <p className="text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                    NOT affected
                  </p>
                </div>
                <ul className="space-y-2.5">
                  {PROTECTED_ITEMS.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0 shadow-[0_0_6px_rgba(16,185,129,0.5)]" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Irreversible warning */}
            <div className="text-center space-y-1">
              <span className="inline-block text-sm font-black text-red-500 bg-red-50 dark:bg-red-500/10 py-2 px-5 rounded-full border border-red-100 dark:border-red-500/20">
                ⚠ This action cannot be undone.
              </span>
              <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide pt-1">
                Your account, billing, and analytics will{' '}
                <span className="text-slate-700 dark:text-slate-200">NOT</span>{' '}
                be affected.
              </p>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => router.back()}
                className="flex-1 px-8 py-4 rounded-2xl text-sm font-black border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-95"
              >
                CANCEL
              </button>
              <button
                onClick={() => setStep('password')}
                className="flex-1 px-8 py-4 rounded-2xl text-sm font-black bg-red-600 text-white shadow-lg shadow-red-500/20 hover:bg-red-700 transition-all active:scale-95"
              >
                CONTINUE →
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
