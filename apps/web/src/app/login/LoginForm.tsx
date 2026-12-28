
'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import {
  canRoleAccess,
  setDemoSession,
  validateDemoLogin,
} from '@/lib/demo-auth';

export function LoginForm() {
  const next = useSearchParams().get('next') || '';

  const [authMode, setAuthMode] = useState<'demo' | 'otp'>('demo');

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [demoErr, setDemoErr] = useState('');
  const [demoLoading, setDemoLoading] = useState(false);

  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [devCode, setDevCode] = useState<string>();
  const [otpErr, setOtpErr] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);

  function handleDemoLogin(e: React.FormEvent) {
    e.preventDefault();
    setDemoErr('');

    if (!username.trim()) {
      setDemoErr('Please enter your email or username.');
      return;
    }

    if (!password.trim()) {
      setDemoErr('Please enter your password.');
      return;
    }

    setDemoLoading(true);

    const matchedAccount = validateDemoLogin(username, password);

    if (!matchedAccount) {
      setDemoLoading(false);
      setDemoErr('Invalid username or password. Please try again.');
      return;
    }

    setDemoSession(matchedAccount);

    let target = matchedAccount.dashboard;

    if (next && next.startsWith('/') && !next.startsWith('//')) {
      if (canRoleAccess(matchedAccount.role, next)) {
        target = next;
      }
    }

    window.location.assign(target);
  }

  async function sendOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setOtpErr('');
    setOtpBusy(true);

    try {
      const r = await api<{ phone: string; devCode?: string }>(
        '/api/auth/otp',
        { body: { phone } },
      );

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
      const r = await api<{ isNew: boolean }>(
        '/api/auth/verify',
        { body: { phone, code } },
      );

      const safeNext =
        next && next.startsWith('/') && !next.startsWith('//')
          ? next
          : '/';

      window.location.assign(
        r.isNew && safeNext === '/'
          ? '/account?welcome=1'
          : safeNext,
      );
    } catch (e) {
      setOtpErr((e as Error).message);
    } finally {
      setOtpBusy(false);
    }
  }

  const inputClass =
    'w-full rounded-lg border border-[#DEDED9] bg-white px-3 py-3 text-sm text-[#252B25] outline-none transition focus:border-[#304B35] focus:ring-2 focus:ring-[#304B35]/10';

  const buttonClass =
    'w-full rounded-lg bg-[#2E4934] py-3 text-sm font-medium text-white transition hover:bg-[#243B29] disabled:opacity-60';

  return (
    <div className="flex flex-col">
      {/* LOGIN FORM */}
      {authMode === 'demo' && (
        <form onSubmit={handleDemoLogin} className="flex flex-col gap-5">
          {/* Email */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#252B25]">
              Email or Username
            </label>

            <input
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setDemoErr('');
              }}
              placeholder="Enter your email or username"
              autoComplete="username"
              className={inputClass}
              required
            />
          </div>

          {/* Password */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium text-[#252B25]">
                Password
              </label>

              <button
                type="button"
                className="text-xs text-[#2E4934] underline underline-offset-2 hover:text-[#1E3323]"
              >
                Forgot your password?
              </button>
            </div>

            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setDemoErr('');
              }}
              placeholder="Enter your password"
              autoComplete="current-password"
              className={inputClass}
              required
            />
          </div>

          {/* Error */}
          {demoErr && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-600">
              {demoErr}
            </div>
          )}

          {/* Login Button */}
          <button
            type="submit"
            disabled={demoLoading}
            className={buttonClass}
          >
            {demoLoading ? 'Logging in...' : 'Login'}
          </button>

          {/* Divider */}
          <div className="flex items-center gap-4">
            <div className="h-px flex-1 bg-[#E6E6E0]" />
            <span className="text-xs text-[#92958E]">OR</span>
            <div className="h-px flex-1 bg-[#E6E6E0]" />
          </div>

          {/* Google Login UI */}
          <button
            type="button"
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#DEDED9] bg-white py-3 text-sm font-medium text-[#252B25] transition hover:bg-[#F8F8F5]"
          >
            <span className="text-lg font-bold text-[#4285F4]">G</span>
            Login with Google
          </button>

          {/* Sign Up */}
          <p className="mt-3 text-center text-sm text-[#555B54]">
            Don&apos;t have an account?{' '}
            <button
              type="button"
              className="font-medium text-[#2E4934] underline underline-offset-2"
            >
              Sign up
            </button>
          </p>

          {/* OTP Option */}
          <div className="mt-2 text-center">
            <button
              type="button"
              onClick={() => {
                setAuthMode('otp');
                setOtpErr('');
              }}
              className="text-xs text-[#777D76] transition hover:text-[#2E4934]"
            >
              Login with Mobile OTP
            </button>
          </div>
        </form>
      )}

      {/* MOBILE OTP */}
      {authMode === 'otp' && (
        <div className="flex flex-col gap-5">
          <button
            type="button"
            onClick={() => setAuthMode('demo')}
            className="mb-1 text-left text-sm text-[#2E4934] hover:underline"
          >
            ← Back to Login
          </button>

          {step === 'phone' ? (
            <form onSubmit={sendOtp} className="flex flex-col gap-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-[#252B25]">
                  Mobile Number
                </label>

                <div className="flex">
                  <span className="flex items-center rounded-l-lg border border-r-0 border-[#DEDED9] bg-[#F7F5EF] px-3 text-sm text-[#555B54]">
                    +91
                  </span>

                  <input
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98765 43210"
                    className={`${inputClass} rounded-l-none`}
                    required
                  />
                </div>
              </div>

              {otpErr && (
                <p className="text-xs text-red-600">{otpErr}</p>
              )}

              <button
                type="submit"
                disabled={otpBusy}
                className={buttonClass}
              >
                {otpBusy ? 'Sending...' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={verifyOtp} className="flex flex-col gap-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-[#252B25]">
                  Verification Code
                </label>

                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/\D/g, ''))
                  }
                  placeholder="Enter 6-digit OTP"
                  className={inputClass}
                  required
                />

                {devCode && (
                  <p className="mt-2 text-xs text-[#777D76]">
                    Development code: {devCode}
                  </p>
                )}
              </div> 

              {otpErr && (
                <p className="text-xs text-red-600">{otpErr}</p>
              )}

              <button
                type="submit"
                disabled={otpBusy || code.length !== 6}
                className={buttonClass}
              >
                {otpBusy ? 'Verifying...' : 'Verify and Login'}
              </button>

              <div className="flex justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="text-[#777D76] underline"
                >
                  Change Number
                </button>

                <button
                  type="button"
                  onClick={() => sendOtp()}
                  className="font-medium text-[#2E4934]"
                >
                  Resend OTP
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
