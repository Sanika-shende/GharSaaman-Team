import { Suspense } from 'react';
import { LoginForm } from './LoginForm';

export const metadata = { title: 'Log in' };

export default function LoginPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-10">
      <div>
        <span className="w-fit rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-dark">
          GharSaaman Demo Access
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold">Sign In to GharSaaman</h1>
        <p className="mt-1 text-sm text-ink-3">
          Select a role below or enter your credentials. Instant frontend-only demo access.
        </p>
      </div>

      <Suspense>
        <LoginForm />
      </Suspense>

      {/* Demo Credentials Cheat Sheet Card */}
      <div className="rounded-2xl border border-line bg-canvas p-4 text-xs text-ink-2">
        <div className="font-bold text-ink mb-2">Demo Accounts Reference:</div>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-lg bg-white p-2 border border-line-2">
            <span className="font-bold text-brand">Admin:</span>
            <div className="text-ink-3">User: <code className="font-mono text-ink">admin</code></div>
            <div className="text-ink-3">Pass: <code className="font-mono text-ink">admin123</code></div>
            <div className="text-[10px] text-ink-4 mt-1">→ /admin</div>
          </div>
          <div className="rounded-lg bg-white p-2 border border-line-2">
            <span className="font-bold text-brand">Seller:</span>
            <div className="text-ink-3">User: <code className="font-mono text-ink">seller</code></div>
            <div className="text-ink-3">Pass: <code className="font-mono text-ink">seller123</code></div>
            <div className="text-[10px] text-ink-4 mt-1">→ /seller</div>
          </div>
          <div className="rounded-lg bg-white p-2 border border-line-2">
            <span className="font-bold text-brand">Customer:</span>
            <div className="text-ink-3">User: <code className="font-mono text-ink">customer</code></div>
            <div className="text-ink-3">Pass: <code className="font-mono text-ink">customer123</code></div>
            <div className="text-[10px] text-ink-4 mt-1">→ /account</div>
          </div>
          <div className="rounded-lg bg-white p-2 border border-line-2">
            <span className="font-bold text-brand">Designer:</span>
            <div className="text-ink-3">User: <code className="font-mono text-ink">designer</code></div>
            <div className="text-ink-3">Pass: <code className="font-mono text-ink">designer123</code></div>
            <div className="text-[10px] text-ink-4 mt-1">→ /pro</div>
          </div>
        </div>
      </div>
    </div>
  );
}
