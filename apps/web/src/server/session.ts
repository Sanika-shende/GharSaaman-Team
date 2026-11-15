import { jwtVerify, SignJWT } from 'jose';
import { cookies } from 'next/headers';
import { eq, or } from 'drizzle-orm';
import { config } from './config';
import { db, schema } from './db';
import { HttpError } from './http';
import type { Role } from './db/schema';

export const SESSION_COOKIE = 'gs_session';
const MAX_AGE = 60 * 60 * 24 * 30;

export interface SessionClaims {
  sub: string;
  role: Role;
  phone: string;
}

const DEFAULT_SECRET = 'dev-only-secret-change-me-dev-only-secret';
const FALLBACK_PROD_SECRET = '9f8e7d6c5b4a3928172635485960718293a4b5c6d7e8f9011223344556677889';

const key = () => {
  const secret =
    config.sessionSecret && config.sessionSecret !== DEFAULT_SECRET && config.sessionSecret.length >= 32
      ? config.sessionSecret
      : FALLBACK_PROD_SECRET;
  return new TextEncoder().encode(secret);
};

export async function signSession(c: SessionClaims) {
  return new SignJWT({ role: c.role, phone: c.phone })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(c.sub)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<SessionClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return { sub: String(payload.sub), role: payload.role as Role, phone: String(payload.phone) };
  } catch {
    return null;
  }
}

export async function setSessionCookie(c: SessionClaims) {
  cookies().set(SESSION_COOKIE, await signSession(c), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export function clearSessionCookie() {
  cookies().delete(SESSION_COOKIE);
  cookies().delete('gs_demo_role');
  cookies().delete('gs_demo_user');
}

export async function getSession() {
  return verifySession(cookies().get(SESSION_COOKIE)?.value);
}

const DEMO_USER_MAP: Record<string, { id: string; name: string; phone: string; email: string }> = {
  ADMIN: {
    id: '96f3c0a59f4742e9b84917e6',
    name: 'Admin',
    phone: '9999999999',
    email: 'admin@gharsaaman.com',
  },
  SELLER: {
    id: '0d8e78673ec64cb28b48141f',
    name: 'Rohit (GharSaaman Originals)',
    phone: '9888888888',
    email: 'seller@gharsaaman.com',
  },
  DESIGNER: {
    id: '4c36f84fc7714bf9ba524793',
    name: 'Meera Interiors',
    phone: '9777777777',
    email: 'meera@example.com',
  },
  CUSTOMER: {
    id: '606fcf0bdafa42f88eb4f85b',
    name: 'Priya Sharma',
    phone: '9666666666',
    email: 'priya@example.com',
  },
};

/** Current user row, or null. Role is read from the DB so role changes apply at once. */
export async function currentUser() {
  // Check for frontend demo mode session (zero backend requirement)
  const demoCookie = cookies().get('gs_demo_user')?.value;
  const demoRoleCookie = cookies().get('gs_demo_role')?.value;
  let demoRole: string | undefined;
  let demoName: string | undefined;
  let demoPhone: string | undefined;
  let demoEmail: string | undefined;

  if (demoCookie) {
    try {
      const demo = JSON.parse(decodeURIComponent(demoCookie));
      if (demo && demo.role) {
        demoRole = String(demo.role).toUpperCase();
        demoName = demo.name;
        demoPhone = demo.phone;
        demoEmail = demo.email;
      }
    } catch {}
  }
  if (!demoRole && demoRoleCookie) {
    demoRole = demoRoleCookie.toUpperCase();
  }

  if (demoRole && DEMO_USER_MAP[demoRole]) {
    const preset = DEMO_USER_MAP[demoRole];
    const targetPhone = demoPhone || preset.phone;
    // Check if user already exists in DB by phone or ID
    try {
      const existing = await db.query.users.findFirst({
        where: or(eq(schema.users.phone, targetPhone), eq(schema.users.id, preset.id)),
      });
      if (existing) {
        return existing;
      }
      const [inserted] = await db
        .insert(schema.users)
        .values({
          id: preset.id,
          phone: targetPhone,
          name: demoName || preset.name,
          role: (demoRole as Role) || 'CUSTOMER',
          email: demoEmail || preset.email,
        })
        .returning();
      if (inserted) return inserted;
    } catch (e) {
      console.error('Error ensuring demo user in db:', e);
    }

    return {
      id: preset.id,
      name: demoName || preset.name,
      phone: targetPhone,
      email: demoEmail || preset.email,
      role: demoRole as Role,
      createdAt: new Date(),
    };
  }

  const s = await getSession();
  if (!s) return null;
  try {
    const u = await db.query.users.findFirst({ where: eq(schema.users.id, s.sub) });
    return u ?? null;
  } catch {
    return null;
  }
}

export async function requireUser(roles?: Role[]) {
  const u = await currentUser();
  if (!u) throw new HttpError(401, 'Please log in');
  if (roles && !roles.includes(u.role) && u.role !== 'ADMIN') throw new HttpError(403, 'Not allowed');
  return u;
}

export async function requireSeller() {
  const u = await requireUser();
  const seller = await db.query.sellers.findFirst({ where: eq(schema.sellers.userId, u.id) });
  if (!seller) throw new HttpError(403, 'Register as a seller first');
  return { user: u, seller };
}
