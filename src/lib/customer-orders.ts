import 'server-only';

import { sql } from 'drizzle-orm';
import { getDb } from '@/src/db';

export interface CustomerOrder {
  id: string;
  totalAmount: string;
  paymentMethod: string;
  status: string;
  items: Array<{ name: string; quantity: number }>;
  createdAt: Date;
}

export async function getCustomerOrders(email: string): Promise<CustomerOrder[]> {
  const result = await getDb().execute(sql`
    SELECT id, total_amount, payment_method, status, items_json, created_at
    FROM orders
    WHERE lower(account_email) = lower(${email})
    ORDER BY created_at DESC
    LIMIT 50
  `);

  return result.rows.map((row) => {
    let rawItems: unknown = row.items_json;
    if (typeof rawItems === 'string') {
      try {
        rawItems = JSON.parse(rawItems);
      } catch {
        rawItems = [];
      }
    }

    const items = Array.isArray(rawItems)
      ? rawItems.flatMap((item) => {
          if (!item || typeof item !== 'object') return [];
          const entry = item as Record<string, unknown>;
          const name = typeof entry.name === 'string' ? entry.name : 'Order item';
          const quantity =
            typeof entry.quantity === 'number' && Number.isSafeInteger(entry.quantity)
              ? entry.quantity
              : 1;
          return [{ name, quantity }];
        })
      : [];

    return {
      id: String(row.id),
      totalAmount: String(row.total_amount),
      paymentMethod: String(row.payment_method),
      status: String(row.status),
      items,
      createdAt: new Date(String(row.created_at)),
    };
  });
}
