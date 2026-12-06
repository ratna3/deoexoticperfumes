import { NextResponse } from 'next/server';

const BLOCKED_PREFIXES = [
  '/dashboard',
  '/wp-admin',
  '/wp-login',
  '/manage',
  '/orders',
  '/.env',
  '/.git',
];

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const ADMIN_RATE_LIMIT_MAX = 60;
const requestLog = new Map();

function isRateLimited(key, maxRequests = RATE_LIMIT_MAX_REQUESTS) {
  const now = Date.now();
  const timestamps = (requestLog.get(key) || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= maxRequests) {
    requestLog.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  requestLog.set(key, timestamps);
  return false;
}

function hasSessionCookie(request) {
  return Boolean(
    request.cookies.get('__Secure-authjs.session-token')?.value ||
    request.cookies.get('authjs.session-token')?.value
  );
}

export function proxy(request) {
  const { pathname } = request.nextUrl;
  const lowerPath = pathname.toLowerCase();

  // Enforce HTTPS in production when behind a reverse proxy (skip localhost)
  const host = request.headers.get('host') || '';
  const isLocalhost = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  const proto = request.headers.get('x-forwarded-proto');
  if (process.env.NODE_ENV === 'production' && !isLocalhost && proto === 'http') {
    const httpsUrl = request.nextUrl.clone();
    httpsUrl.protocol = 'https:';
    return NextResponse.redirect(httpsUrl, 308);
  }

  // Block unauthorized access or probing of hidden paths with generic 404
  if (BLOCKED_PREFIXES.some((prefix) => lowerPath === prefix || lowerPath.startsWith(`${prefix}/`))) {
    console.warn(`[Security] Blocked probe to restricted path: ${pathname}`);
    if (lowerPath.startsWith('/api/')) {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 });
    }
    return NextResponse.rewrite(new URL('/not-found', request.url), { status: 404 });
  }

  const forwardedFor = request.headers.get('x-forwarded-for') || '';
  const clientIp = forwardedFor.split(',')[0]?.trim() || 'unknown';

  // Protect /admin and /api/admin (defense in depth alongside server session checks)
  if (lowerPath === '/admin' || lowerPath.startsWith('/admin/') || lowerPath.startsWith('/api/admin')) {
    if (isRateLimited(`admin:${clientIp}`, ADMIN_RATE_LIMIT_MAX)) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a moment.' },
        { status: 429 }
      );
    }

    const isLoginRoute = lowerPath === '/admin/login';
    if (!isLoginRoute && !hasSessionCookie(request)) {
      if (lowerPath.startsWith('/api/admin')) {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
      }
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/admin/login';
      loginUrl.search = '';
      return NextResponse.redirect(loginUrl);
    }

    const response = NextResponse.next();
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    return response;
  }

  // Rate limit auth and state-changing public APIs
  if (
    (request.method === 'POST' &&
      (lowerPath.startsWith('/api/checkout') || lowerPath.startsWith('/api/contact'))) ||
    lowerPath.startsWith('/api/auth/signin')
  ) {
    if (isRateLimited(`pub:${clientIp}`, RATE_LIMIT_MAX_REQUESTS)) {
      console.warn(`[Security] Rate limit exceeded on ${pathname} from ${clientIp}`);
      return NextResponse.json(
        { success: false, message: 'Too many requests. Please wait a moment and try again.' },
        { status: 429 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
