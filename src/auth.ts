import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { getAdminEmailAllowlist } from './env';
import { getVerifiedGoogleEmail } from './lib/google-auth';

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

      if (!getVerifiedGoogleEmail(profile)) {
        return '/admin/login?error=AccessDenied';
      }

      return true;
    },
    async jwt({ token, profile }) {
      if (profile) {
        const email = getVerifiedGoogleEmail(profile);
        if (email) {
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
