/**
 * Frontend-only Demo Authentication System for GharSaaman Studio.
 * Validates demo credentials completely in the browser with zero backend/API dependencies.
 * Compatible with Vercel deployment and local demo testing.
 */

export interface DemoAccount {
  id: string;
  username: string;
  password: string;
  role: 'ADMIN' | 'SELLER' | 'CUSTOMER' | 'DESIGNER';
  name: string;
  phone: string;
  email: string;
  dashboard: string;
  description: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: '96f3c0a59f4742e9b84917e6',
    username: 'admin',
    password: 'admin123',
    role: 'ADMIN',
    name: 'Platform Admin',
    phone: '9999999999',
    email: 'admin@gharsaaman.com',
    dashboard: '/admin',
    description: 'Admin Portal (product approval queue, seller KYC, payouts)',
  },
  {
    id: '0d8e78673ec64cb28b48141f',
    username: 'seller',
    password: 'seller123',
    role: 'SELLER',
    name: 'Rohit (GharSaaman Originals)',
    phone: '9888888888',
    email: 'seller@gharsaaman.com',
    dashboard: '/seller',
    description: 'Seller Hub (manage inventory, 3D listings, pack & ship orders)',
  },
  {
    id: '606fcf0bdafa42f88eb4f85b',
    username: 'customer',
    password: 'customer123',
    role: 'CUSTOMER',
    name: 'Priya Sharma',
    phone: '9666666666',
    email: 'priya@example.com',
    dashboard: '/account',
    description: 'Customer Account (3D room designs, shopping cart, orders)',
  },
  {
    id: '4c36f84fc7714bf9ba524793',
    username: 'designer',
    password: 'designer123',
    role: 'DESIGNER',
    name: 'Meera Interiors',
    phone: '9777777777',
    email: 'meera@example.com',
    dashboard: '/pro',
    description: 'Pro Workspace (client directory, 3D room proposals, design fees)',
  },
];

const STORAGE_KEY = 'gs_demo_user';
const COOKIE_ROLE_KEY = 'gs_demo_role';
const COOKIE_USER_KEY = 'gs_demo_user';

/**
 * Validates username and password on the frontend with ZERO backend API calls.
 */
export function validateDemoLogin(username: string, password: string): DemoAccount | null {
  const u = username.trim().toLowerCase();
  const p = password.trim();
  const match = DEMO_ACCOUNTS.find(
    (acc) => (acc.username.toLowerCase() === u || acc.phone === u) && acc.password === p,
  );
  return match ?? null;
}

/**
 * Saves the demo login session in localStorage and sets a browser cookie for middleware/SSR compatibility.
 */
export function setDemoSession(account: DemoAccount): void {
  if (typeof window === 'undefined') return;

  // 1. Store in localStorage (primary client-side session storage)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(account));
  } catch {}

  // 2. Set cookies (allows Next.js middleware and SSR components to verify role without API calls)
  const maxAge = 60 * 60 * 24 * 7; // 7 days
  document.cookie = `${COOKIE_ROLE_KEY}=${account.role}; path=/; max-age=${maxAge}; SameSite=Lax`;
  document.cookie = `${COOKIE_USER_KEY}=${encodeURIComponent(JSON.stringify(account))}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

/**
 * Retrieves the current demo session from localStorage.
 */
export function getDemoSession(): DemoAccount | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Clears demo session from localStorage and cookies.
 */
export function clearDemoSession(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
  document.cookie = `${COOKIE_ROLE_KEY}=; path=/; max-age=0; SameSite=Lax`;
  document.cookie = `${COOKIE_USER_KEY}=; path=/; max-age=0; SameSite=Lax`;
}

/**
 * Checks if a demo user is currently authenticated.
 */
export function isDemoAuthenticated(): boolean {
  return getDemoSession() !== null;
}

/**
 * Checks if a given role is permitted to access a specific route pathname.
 */
export function canRoleAccess(role: DemoAccount['role'], pathname: string): boolean {
  if (role === 'ADMIN') return true; // Admin has full access across all dashboards
  if (pathname.startsWith('/admin')) return false;
  if (pathname.startsWith('/pro')) return role === 'DESIGNER';
  if (pathname.startsWith('/seller')) return role === 'SELLER';
  return true;
}
