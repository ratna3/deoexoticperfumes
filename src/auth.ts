import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { z } from 'zod';
import { getAdminEmailAllowlist } from './env';

const googleProfileSchema = z
  .object({
    email: z.string().email(),
    email_verified: z.boolean(),
    name: z.string().optional(),
    picture: z.string().optional(),
  })
  .passthrough();

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      authorization: {
        params: {
          prompt: 'select_account',
        },
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 4 * 60 * 60, // 4 hours
  },
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === 'production'
          ? '__Secure-authjs.session-token'
          : 'authjs.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
  pages: {
    signIn: '/admin/login',
    error: '/admin/login',
  },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== 'google') {
        return '/admin/login?error=AccessDenied';
      }

      const parsed = googleProfileSchema.safeParse(profile);
      if (!parsed.success || parsed.data.email_verified !== true) {
        return '/admin/login?error=AccessDenied';
      }

      const email = parsed.data.email.trim().toLowerCase();
      const allowlist = getAdminEmailAllowlist();
      if (!allowlist.has(email)) {
        console.warn('[Security] Denied non-allowlisted admin login attempt');
        return '/admin/login?error=AccessDenied';
      }

      return true;
    },
    async jwt({ token, profile }) {
      if (profile) {
        const parsed = googleProfileSchema.safeParse(profile);
        if (parsed.success && parsed.data.email_verified === true) {
          const email = parsed.data.email.trim().toLowerCase();
          token.email = email;
          token.isAdmin = getAdminEmailAllowlist().has(email);
        } else {
          token.isAdmin = false;
        }
      } else if (typeof token.email === 'string') {
        token.isAdmin = getAdminEmailAllowlist().has(token.email.trim().toLowerCase());
      } else {
        token.isAdmin = false;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const email = typeof token.email === 'string' ? token.email.trim().toLowerCase() : '';
        const allowed = Boolean(email) && token.isAdmin === true && getAdminEmailAllowlist().has(email);
        session.user.email = email;
        (session.user as { isAdmin?: boolean }).isAdmin = allowed;
      }
      return session;
    },
  },
});
