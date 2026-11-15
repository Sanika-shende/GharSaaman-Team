'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Button, Field, Input } from '@/components/ui';
import { api } from '@/lib/api';
import {
  canRoleAccess,
  DEMO_ACCOUNTS,
  setDemoSession,
  validateDemoLogin,
  type DemoAccount,
} from '@/lib/demo-auth';

export function LoginForm() {
  const next = useSearchParams().get('next') || '';

  // Mode: 'demo' (frontend-only username/password) or 'otp' (production phone OTP)
  const [authMode, setAuthMode] = useState<'demo' | 'otp'>('demo');

  // Demo Login State (Frontend Only - Zero API Calls)
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [demoErr, setDemoErr] = useState('');
  const [demoLoading, setDemoLoading] = useState(false);

  // Phone OTP State (Production Mode)
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [devCode, setDevCode] = useState<string>();
  const [otpErr, setOtpErr] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);

  // Quick fill handler for demo accounts
  function handleQuickFill(acc: DemoAccount) {
    setUsername(acc.username);
    setPassword(acc.password);
    setDemoErr('');
  }

  // Frontend-only demo authentication handler (ZERO API calls)
  function handleDemoLogin(e: React.FormEvent) {
    e.preventDefault();
    setDemoErr('');

    if (!username.trim()) {
      setDemoErr('Please enter a demo username.');
      return;
    }
    if (!password.trim()) {
      setDemoErr('Please enter a password.');
      return;
    }

    setDemoLoading(true);

    // Validate entirely on the frontend
    const matchedAccount = validateDemoLogin(username, password);

    if (!matchedAccount) {
      setDemoLoading(false);
      setDemoErr('Invalid username or password. Please use one of the demo accounts below.');
      return;
    }

    // Save session in localStorage and set client cookies for route access
    setDemoSession(matchedAccount);

    // Determine target dashboard
    let target = matchedAccount.dashboard;
    if (next && next.startsWith('/') && !next.startsWith('//')) {
      if (canRoleAccess(matchedAccount.role, next)) {
        target = next;
      }
    }

    // Immediate full-page navigation to the user's role dashboard
    window.location.assign(target);
  }

  // Production OTP handlers (preserved for backward compatibility)
  async function sendOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setOtpErr('');
    setOtpBusy(true);
    try {
      const r = await api<{ phone: string; devCode?: string }>('/api/auth/otp', { body: { phone } });
      setPhone(r.phone);
      setDevCode(r.devCode);
      setStep('code');
    } catch (e) {
      setOtpErr((e as Error).message);
    } finally {
      setOtpBusy(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setOtpErr('');
    setOtpBusy(true);
    try {
      const r = await api<{ isNew: boolean }>('/api/auth/verify', { body: { phone, code } });
      const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
      window.location.assign(r.isNew && safeNext === '/' ? '/account?welcome=1' : safeNext);
    } catch (e) {
      setOtpErr((e as Error).message);
    } finally {
      setOtpBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Mode Switcher Tabs */}
      <div className="flex rounded-xl bg-canvas p-1 border border-line-2">
        <button
          type="button"
          onClick={() => {
            setAuthMode('demo');
            setDemoErr('');
          }}
          className={`flex-1 rounded-lg py-2 text-xs font-bold transition-all ${
            authMode === 'demo'
              ? 'bg-white text-ink shadow-sm'
              : 'text-ink-3 hover:text-ink'
          }`}
        >
          Demo Login (Instant)
        </button>
        <button
          type="button"
          onClick={() => {
            setAuthMode('otp');
            setOtpErr('');
          }}
          className={`flex-1 rounded-lg py-2 text-xs font-bold transition-all ${
            authMode === 'otp'
              ? 'bg-white text-ink shadow-sm'
              : 'text-ink-3 hover:text-ink'
          }`}
        >
          Mobile OTP (Production)
        </button>
      </div>

      {authMode === 'demo' ? (
        /* FRONTEND-ONLY DEMO LOGIN FORM */
        <form onSubmit={handleDemoLogin} className="flex flex-col gap-4">
          {/* Quick-fill Role Selection Pills */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-ink-3">Click to quick-fill credentials:</span>
            <div className="grid grid-cols-4 gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => {
                const isSelected = username.toLowerCase() === acc.username.toLowerCase();
                return (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => handleQuickFill(acc)}
                    className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-all text-center ${
                      isSelected
                        ? 'border-brand bg-brand-soft text-brand-dark ring-2 ring-brand/30'
                        : 'border-line-2 bg-canvas hover:border-ink-3 text-ink-2'
                    }`}
                  >
                    {acc.role.charAt(0) + acc.role.slice(1).toLowerCase()}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Username Field */}
          <Field label="Username or Role" error={demoErr ? '' : undefined}>
            <Input
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setDemoErr('');
              }}
              placeholder="admin, seller, customer, or designer"
              autoFocus
              autoComplete="username"
            />
          </Field>

          {/* Password Field */}
          <Field label="Password">
            <Input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setDemoErr('');
              }}
              placeholder="e.g. admin123, seller123..."
              autoComplete="current-password"
            />
          </Field>

          {/* Error Message */}
          {demoErr && (
            <div className="rounded-xl border border-bad/20 bg-bad/5 p-3 text-xs text-bad">
              {demoErr}
            </div>
          )}

          {/* Submit Button */}
          <Button size="lg" type="submit" loading={demoLoading}>
            Sign in as {username ? username.charAt(0).toUpperCase() + username.slice(1) : 'User'}
          </Button>

          <p className="text-center text-xs text-ink-4">
            Runs entirely on frontend with localStorage. No backend API calls.
          </p>
        </form>
      ) : (
        /* PRODUCTION MOBILE OTP FORM */
        step === 'phone' ? (
          <form onSubmit={sendOtp} className="flex flex-col gap-4">
            <Field label="Mobile number" error={otpErr}>
              <div className="flex">
                <span className="flex h-10 items-center rounded-l-[10px] border border-r-0 border-line-2 bg-canvas px-3 text-sm text-ink-3">
                  +91
                </span>
                <Input
                  className="rounded-l-none"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98765 43210"
                  autoFocus
                />
              </div>
            </Field>
            <Button size="lg" loading={otpBusy}>
              Send code
            </Button>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="flex flex-col gap-4">
            <Field
              label={`Code sent to +91 ${phone}`}
              error={otpErr}
              hint={devCode ? `Development mode: your code is ${devCode}` : undefined}
            >
              <Input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="6-digit code"
                autoFocus
                className="text-lg tracking-[0.4em]"
              />
            </Field>
            <Button size="lg" loading={otpBusy} disabled={code.length !== 6}>
              Verify and continue
            </Button>
            <div className="flex justify-between text-sm">
              <button type="button" className="text-ink-3 underline" onClick={() => setStep('phone')}>
                Change number
              </button>
              <button type="button" className="font-semibold text-brand" onClick={() => sendOtp()}>
                Resend code
              </button>
            </div>
          </form>
        )
      )}
    </div>
  );
}
