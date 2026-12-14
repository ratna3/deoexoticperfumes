import { Breadcrumbs } from '../components/Breadcrumbs';
import { DiffusionText } from '@/components/ui/diffusion-text';
import { ScrollEncryptedText } from '@/components/ui/scroll-encrypted-text';
import { FragranceFinderForm } from '@/components/finder/fragrance-finder-form';
import { getDbProducts } from '@/app/lib/db';
import styles from '../about/about.module.css';

export const metadata = {
  title: 'AromaPick — Product Curation',
  description:
    'Curate a fragrance set from the published Deo Exotic collection. Explore product notes and choose presentation packaging.',
  alternates: {
    canonical: '/aromapick',
  },
  openGraph: {
    title: 'AromaPick — Product Curation | Deo Exotic Perfumers',
    description:
      'Explore published fragrances, choose products by their olfactory notes, and curate a set with presentation packaging.',
    url: 'https://deoexoticperfumes.vercel.app/aromapick',
    images: [
      {
        url: '/images/Treasure-box.png',
        width: 1200,
        height: 630,
        alt: 'AromaPick product curation by Deo Exotic Perfumers',
      },
    ],
  },
};

export const dynamic = 'force-dynamic';

export default async function AromaPickPage() {
  const products = await getDbProducts();
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'AromaPick' },
  ];

  return (
    <div className={styles.aboutPage}>
      <section className={styles.heroSection}>
        <div className="container">
          <Breadcrumbs items={breadcrumbs} />
          <span className={styles.eyebrow}>Bespoke Olfactory Curation</span>
          <DiffusionText as="h1" className={styles.heroTitle}>
            AromaPick Atelier
          </DiffusionText>
          <ScrollEncryptedText
            text="Choose from products currently published in the store, explore their notes, and build a curated fragrance set."
            className={styles.heroLead}
            delay={0.15}
          />
        </div>
      </section>

      <FragranceFinderForm products={products} />
    </div>
  );
}
