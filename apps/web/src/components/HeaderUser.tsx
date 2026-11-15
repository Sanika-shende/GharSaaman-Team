'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { clearDemoSession, getDemoSession, type DemoAccount } from '@/lib/demo-auth';

interface HeaderUserProps {
  initialUser: {
    name?: string | null;
    phone?: string | null;
    role?: string;
  } | null;
}

export function HeaderUser({ initialUser }: HeaderUserProps) {
  const [user, setUser] = useState(initialUser);
  const [demo, setDemo] = useState<DemoAccount | null>(null);

  useEffect(() => {
    const d = getDemoSession();
    setDemo(d);
    if (d) {
      setUser({
        name: d.name,
        phone: d.phone,
        role: d.role,
      });
    }
  }, []);

  function handleLogout() {
    clearDemoSession();
    window.location.href = '/login';
  }

  if (!user && !demo) {
    return (
      <Link
        href="/login"
        className="ml-1 rounded-[10px] bg-ink px-3 py-1.5 text-sm font-semibold text-white hover:bg-black transition-colors"
      >
        Log in
      </Link>
    );
  }

  const displayName = user?.name || demo?.name || user?.phone || 'User';
  const role = user?.role || demo?.role || 'CUSTOMER';
  const initial = displayName.slice(0, 1).toUpperCase();

  return (
    <div className="ml-1 flex items-center gap-2">
      <Link
        href="/account"
        className="flex items-center gap-2 rounded-full border border-line-2 bg-canvas px-2.5 py-1 hover:border-ink-3 transition-colors"
        title={`Logged in as ${displayName} (${role})`}
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">
          {initial}
        </span>
        <span className="hidden text-xs font-semibold text-ink sm:inline">
          {displayName.split(' ')[0]}
        </span>
        <span className="hidden rounded bg-ink/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-ink-3 sm:inline">
          {role.toLowerCase()}
        </span>
      </Link>
      <button
        onClick={handleLogout}
        className="text-xs text-ink-3 hover:text-bad underline transition-colors"
        title="Log out"
      >
        Logout
      </button>
    </div>
  );
}
