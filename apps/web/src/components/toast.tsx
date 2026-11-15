'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

type Toast = { id: number; text: string; tone: 'ok' | 'bad' | 'info'; action?: { label: string; href: string } };
const Ctx = createContext<(text: string, tone?: Toast['tone'], action?: Toast['action']) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast['tone'] = 'info', action?: Toast['action']) => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, text, tone, action }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4200);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`pointer-events-auto flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${t.tone === 'bad' ? 'bg-bad' : t.tone === 'ok' ? 'bg-ok' : 'bg-ink'}`}>
            <span>{t.text}</span>
            {t.action && (
              <a href={t.action.href} className="font-bold underline underline-offset-2">
                {t.action.label}
              </a>
            )}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
