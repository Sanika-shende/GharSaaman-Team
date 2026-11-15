import { jwtVerify } from 'jose';
import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED: [string, string[] | null][] = [
  ['/design', null],
  ['/account', null],
  ['/orders', null],
  ['/checkout', null],
  ['/wishlist', null],
  ['/seller', ['SELLER', 'ADMIN']],
  ['/pro', ['DESIGNER', 'ADMIN']],
  ['/admin', ['ADMIN']],
];

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const rule = PROTECTED.find(([p]) => pathname === p || pathname.startsWith(p + '/'));
  if (!rule) return NextResponse.next();

  // 1. Separate Demo Mode: frontend demo session via cookie (zero backend/API requirement)
  const demoRole = req.cookies.get('gs_demo_role')?.value;
  if (demoRole) {
    if (rule[1] && !rule[1].includes(demoRole)) {
      const url = req.nextUrl.clone();
      url.pathname = '/account';
      url.search = `?denied=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  // 2. Production JWT session verification
  const token = req.cookies.get('gs_session')?.value;
  let role: string | null = null;
  if (token) {
    try {
      const secret = new TextEncoder().encode(process.env.SESSION_SECRET || 'dev-only-secret-change-me-dev-only-secret');
      const { payload } = await jwtVerify(token, secret);
      role = String(payload.role);
    } catch {
      role = null;
    }
  }
  if (!role) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  if (rule[1] && !rule[1].includes(role)) {
    const url = req.nextUrl.clone();
    url.pathname = '/account';
    url.search = `?denied=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/design/:path*', '/account/:path*', '/orders/:path*', '/checkout/:path*', '/wishlist/:path*', '/seller/:path*', '/pro/:path*', '/admin/:path*'],
};
