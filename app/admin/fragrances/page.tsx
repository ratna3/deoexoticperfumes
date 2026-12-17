import { redirect } from 'next/navigation';
import { AromaPickFragranceForm } from '@/components/admin/aromapick-fragrance-form';
import { DeleteAromaPickFragranceButton } from '@/components/admin/aromapick-fragrance-actions';
import { getVerifiedAdminSession } from '@/src/lib/admin-auth';
import { getAdminAromaPickFragrances } from '@/src/lib/admin-queries';
import { AROMAPICK_AUDIENCES } from '@/src/lib/aromapick-constants';
import { logServerError } from '@/src/lib/server-errors';
import styles from '../admin.module.css';

export const dynamic = 'force-dynamic';

export default async function AdminAromaPickFragrancesPage() {
  const admin = await getVerifiedAdminSession();
  if (!admin) {
    redirect('/admin/login');
  }

  let fragrances: Awaited<ReturnType<typeof getAdminAromaPickFragrances>>;
  try {
    fragrances = await getAdminAromaPickFragrances();
  } catch (error) {
    logServerError('[Admin] Unable to load AromaPick fragrances:', error);
    return (
      <div role="alert" className={styles.card}>
        <h1 className={styles.pageTitle}>Fragrance list unavailable</h1>
        <p>
          The fragrance list could not be loaded. Refresh the page; technical details
          have been recorded on the server.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>AromaPick Fragrances</h1>
          <p className={styles.formDescription}>
            Add the fragrance names and notes shown on the public AromaPick page.
          </p>
        </div>
      </div>

      <AromaPickFragranceForm />

      <section className={styles.card} aria-labelledby="aromapick-list-title">
        <h2 className={styles.sectionTitle} id="aromapick-list-title">
          Added fragrances ({fragrances.length})
        </h2>
        {fragrances.length === 0 ? (
          <p>No AromaPick fragrances have been added yet.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Fragrance name</th>
                  <th scope="col">Smells similar to</th>
                  <th scope="col">For</th>
                  <th scope="col">Price</th>
                  <th scope="col">Fragrance notes</th>
                  <th scope="col">Manage</th>
                </tr>
              </thead>
              <tbody>
                {fragrances.map((fragrance) => (
                  <tr key={fragrance.id}>
                    <td>{fragrance.name}</td>
                    <td>{fragrance.similarTo || '—'}</td>
                    <td>
                      {fragrance.audienceCategories
                        .map(
                          (category) =>
                            AROMAPICK_AUDIENCES.find((option) => option.value === category)?.label ??
                            category
                        )
                        .join(', ')}
                    </td>
                    <td>₹{Number(fragrance.price).toLocaleString('en-IN')}</td>
                    <td>
                      <div className={styles.aromaTagList}>
                        {fragrance.noteTags.map((tag) => (
                          <span className={styles.aromaTag} key={tag}>
                            {tag}
                          </span>
                        ))}
                      </div>
                      {fragrance.notes && (
                        <p className={styles.aromaNotesCell}>{fragrance.notes}</p>
                      )}
                    </td>
                    <td>
                      <div className={styles.rowActions}>
                        <details>
                          <summary className={styles.smallBtn}>Edit</summary>
                          <div className={styles.fragranceEditor}>
                            <AromaPickFragranceForm
                              fragrance={{
                                id: fragrance.id,
                                name: fragrance.name,
                                similarTo: fragrance.similarTo,
                                notes: fragrance.notes,
                                noteTags: fragrance.noteTags,
                                audienceCategories: fragrance.audienceCategories,
                                price: fragrance.price,
                              }}
                            />
                          </div>
                        </details>
                        <DeleteAromaPickFragranceButton
                          id={fragrance.id}
                          name={fragrance.name}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
