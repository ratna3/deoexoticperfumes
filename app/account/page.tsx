import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/src/auth';
import { getCustomerOrders, type CustomerOrder } from '@/src/lib/customer-orders';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';

function formatAmount(value: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return 'Amount unavailable';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

export default async function AccountOrdersPage() {
  const session = await auth();
  const user = session?.user;
  const rawEmail = user?.email;
  if (!user || !rawEmail) redirect('/admin/login');

  const email = rawEmail.trim().toLowerCase();
  if ((user as { isAdmin?: boolean }).isAdmin) {
    redirect('/admin');
  }

  let orders: CustomerOrder[];
  let loadFailed = false;
  try {
    orders = await getCustomerOrders(email);
  } catch {
    console.error('[Account] Unable to load customer orders');
    orders = [];
    loadFailed = true;
  }

  return (
    <section className={`container ${styles.account}`}>
      <header className={styles.header}>
        <h1 className={styles.title}>Your orders</h1>
        <p>Signed in as {email}. Orders placed while signed in with this account appear here.</p>
      </header>

      {loadFailed ? (
        <p className={styles.notice} role="alert">
          Order history is temporarily unavailable. Please try again later or contact customer support.
        </p>
      ) : orders.length === 0 ? (
        <div className={styles.empty}>
          <h2>No orders found</h2>
          <p>Sign in before checkout to have new orders appear here.</p>
          <Link className="btn btn-primary" href="/shop">Browse fragrances</Link>
        </div>
      ) : (
        <div className={styles.orderList}>
          {orders.map((order) => (
            <article className={styles.order} key={order.id}>
              <div className={styles.orderHeader}>
                <div>
                  <h2>Order {order.id}</h2>
                  <time dateTime={order.createdAt.toISOString()}>
                    {order.createdAt.toLocaleDateString('en-IN', {
                      dateStyle: 'medium',
                      timeZone: 'UTC',
                    })}
                  </time>
                </div>
                <span className={styles.status}>{order.status}</span>
              </div>
              <ul className={styles.items}>
                {order.items.map((item, index) => (
                  <li key={`${item.name}-${index}`}>{item.name} × {item.quantity}</li>
                ))}
              </ul>
              <p className={styles.total}>
                {formatAmount(order.totalAmount)} · {order.paymentMethod}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
