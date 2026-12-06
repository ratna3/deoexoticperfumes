import 'server-only';
import { auth } from '@/src/auth';
import { getAdminEmailAllowlist } from '@/src/env';

export interface AdminSession {
  email: string;
  name: string;
}

export class UnauthorizedAdminError extends Error {
  readonly statusCode: 401 | 403;

  constructor(message: string, statusCode: 401 | 403 = 403) {
    super(message);
    this.name = 'UnauthorizedAdminError';
    this.statusCode = statusCode;
  }
}

export async function getVerifiedAdminSession(): Promise<AdminSession | null> {
  const session = await auth();
  const email = session?.user?.email?.trim().toLowerCase();
  const isAdminFlag = (session?.user as { isAdmin?: boolean } | undefined)?.isAdmin === true;

  if (!email || !isAdminFlag) {
    return null;
  }

  const allowlist = getAdminEmailAllowlist();
  if (!allowlist.has(email)) {
    return null;
  }

  return {
    email,
    name: session?.user?.name?.trim() || email,
  };
}

export async function requireAdminSession(): Promise<AdminSession> {
  const session = await auth();
  if (!session?.user?.email) {
    throw new UnauthorizedAdminError('Authentication required', 401);
  }

  const email = session.user.email.trim().toLowerCase();
  const isAdminFlag = (session.user as { isAdmin?: boolean }).isAdmin === true;
  const allowlist = getAdminEmailAllowlist();

  if (!isAdminFlag || !allowlist.has(email)) {
    throw new UnauthorizedAdminError('Forbidden: admin access required', 403);
  }

  return {
    email,
    name: session.user.name?.trim() || email,
  };
}
