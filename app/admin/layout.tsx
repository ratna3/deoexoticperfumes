import type { Metadata } from 'next';
import Link from 'next/link';
import { signOut } from '@/src/auth';
import { getVerifiedAdminSession } from '@/src/lib/admin-auth';
import styles from './admin.module.css';

export const metadata: Metadata = {
  title: 'Atelier Admin',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getVerifiedAdminSession();

  return (
    <div className={styles.adminShell}>
      {admin && (
        <div className={styles.adminNav}>
          <div className={`container ${styles.adminNavInner}`}>
            <nav className={styles.adminNavLinks} aria-label="Admin Navigation">
              <Link href="/admin" className={styles.adminNavLink}>
                Products
              </Link>
              <Link href="/admin/products/new" className={styles.adminNavLink}>
                + Add Product
              </Link>
              <Link href="/admin/fragrances" className={styles.adminNavLink}>
                AromaPick Fragrances
              </Link>
              <Link href="/admin/audit" className={styles.adminNavLink}>
                Audit Log
              </Link>
              <Link href="/shop" className={styles.adminNavLink}>
                View Shop →
              </Link>
            </nav>

            <div className={styles.adminUserBar}>
              <span>{admin.email}</span>
              <form
                action={async () => {
                  'use server';
                  await signOut({ redirectTo: '/admin/login' });
                }}
              >
                <button type="submit" className={styles.smallBtn}>
                  Sign Out
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      <div className="container">{children}</div>
    </div>
  );
}
