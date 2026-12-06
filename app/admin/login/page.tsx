import { redirect } from 'next/navigation';
import { signIn } from '@/src/auth';
import { getVerifiedAdminSession } from '@/src/lib/admin-auth';
import styles from '../admin.module.css';

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const admin = await getVerifiedAdminSession();
  if (admin) {
    redirect('/admin');
  }

  const resolvedParams = await searchParams;
  const isDenied = resolvedParams?.error === 'AccessDenied' || resolvedParams?.error === 'Configuration';

  return (
    <div style={{ maxWidth: 460, margin: '64px auto' }}>
      <div className={styles.card}>
        <p style={{ fontSize: '0.75rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 8 }}>
          Deo Exotic Atelier
        </p>
        <h1 className={styles.pageTitle} style={{ fontSize: '1.8rem', marginBottom: 10 }}>
          Admin Sign In
        </h1>
        <p style={{ color: 'var(--ink-soft)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: 20 }}>
          Restricted to authorized Deo Exotic administrators via Google authentication.
        </p>

        {isDenied && (
          <div
            role="alert"
            style={{
              padding: '12px 14px',
              borderRadius: 6,
              marginBottom: 18,
              background: 'rgba(230, 57, 70, 0.12)',
              border: '1px solid rgba(230, 57, 70, 0.4)',
              color: '#ff9ca3',
              fontSize: '0.85rem',
            }}
          >
            Not authorized. Your Google account is not on the administrator allowlist.
          </div>
        )}

        <form
          action={async () => {
            'use server';
            await signIn('google', { redirectTo: '/admin' });
          }}
        >
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Sign in with Google
          </button>
        </form>
      </div>
    </div>
  );
}
