import 'server-only';
import { asc } from 'drizzle-orm';
import { getDb } from '@/src/db';
import { aromaFragrances } from '@/src/db/schema';
import { logServerError } from '@/src/lib/server-errors';

export async function getAromaPickFragrances() {
  try {
    return await getDb()
      .select({
        id: aromaFragrances.id,
        name: aromaFragrances.name,
        similarTo: aromaFragrances.similarTo,
        notes: aromaFragrances.notes,
        noteTags: aromaFragrances.noteTags,
        audienceCategories: aromaFragrances.audienceCategories,
        price: aromaFragrances.price,
      })
      .from(aromaFragrances)
      .orderBy(asc(aromaFragrances.name));
  } catch (error) {
    logServerError('[AromaPick] Unable to load fragrances:', error);
    throw new Error('Unable to load AromaPick fragrances.');
  }
}
