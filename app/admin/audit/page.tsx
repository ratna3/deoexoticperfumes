import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getVerifiedAdminSession } from '@/src/lib/admin-auth';
import { getAdminAuditLogs } from '@/src/lib/admin-queries';
import styles from '../admin.module.css';

export const dynamic = 'force-dynamic';

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await getVerifiedAdminSession();
  if (!admin) {
    redirect('/admin/login');
  }

  const rawParams = await searchParams;
  const data = await getAdminAuditLogs({
    page: typeof rawParams.page === 'string' ? rawParams.page : '1',
    pageSize: '25',
    entity: typeof rawParams.entity === 'string' ? rawParams.entity : 'all',
  });

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Audit Log</h1>
        <Link href="/admin" className="btn btn-ghost">
          ← Back to Products
        </Link>
      </div>

      <div className={styles.card}>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Admin</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Details</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--ink-muted)' }}>
                    No audit entries recorded yet.
                  </td>
                </tr>
              ) : (
                data.items.map((entry) => (
                  <tr key={entry.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
                      {new Date(entry.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td>{entry.adminEmail}</td>
                    <td>
                      <span className={`${styles.badge} ${styles.badgeDraft}`}>{entry.action}</span>
                    </td>
                    <td>
                      {entry.entity} ({entry.entityId.slice(0, 8)}…)
                    </td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--ink-soft)', maxWidth: 280 }}>
                      {JSON.stringify(entry.diff)}
                    </td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{entry.ip}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 16,
            fontSize: '0.82rem',
            color: 'var(--ink-muted)',
          }}
        >
          <span>
            Page {data.page} of {data.totalPages} ({data.total} events)
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            {data.page > 1 && (
              <Link href={`/admin/audit?page=${data.page - 1}`} className={styles.smallBtn}>
                Previous
              </Link>
            )}
            {data.page < data.totalPages && (
              <Link href={`/admin/audit?page=${data.page + 1}`} className={styles.smallBtn}>
                Next
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
