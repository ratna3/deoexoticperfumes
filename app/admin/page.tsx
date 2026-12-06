import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getVerifiedAdminSession } from '@/src/lib/admin-auth';
import { getAdminProductsList } from '@/src/lib/admin-queries';
import { ProductsTable } from '@/components/admin/products-table';
import styles from './admin.module.css';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await getVerifiedAdminSession();
  if (!admin) {
    redirect('/admin/login');
  }

  const rawParams = await searchParams;
  const queryInput: Record<string, unknown> = {
    q: typeof rawParams.q === 'string' ? rawParams.q : '',
    status: typeof rawParams.status === 'string' ? rawParams.status : 'all',
    sort: typeof rawParams.sort === 'string' ? rawParams.sort : 'newest',
    page: typeof rawParams.page === 'string' ? rawParams.page : '1',
    pageSize: '20',
  };

  const data = await getAdminProductsList(queryInput);

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Catalog Products</h1>
        <Link href="/admin/products/new" className="btn btn-primary">
          + New Product
        </Link>
      </div>

      <ProductsTable
        initialItems={data.items}
        total={data.total}
        page={data.page}
        totalPages={data.totalPages}
        initialQuery={{
          q: data.query.q,
          status: data.query.status,
          sort: data.query.sort,
        }}
      />
    </div>
  );
}
