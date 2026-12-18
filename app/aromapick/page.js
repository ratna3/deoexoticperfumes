import Link from 'next/link';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { DiffusionText } from '@/components/ui/diffusion-text';
import { ScrollEncryptedText } from '@/components/ui/scroll-encrypted-text';
import { AromaPickBuilder } from '@/components/finder/aromapick-builder';
import { getAromaPickFragrances } from '@/src/lib/aromapick';
import { SITE_MEDIA } from '@/lib/data/media';
import styles from './aromapick.module.css';
import aboutStyles from '../about/about.module.css';

export const metadata = {
  title: 'AromaPick — Find Your Fragrance | Deo Exotic',
  description:
    'Explore Deo Exotic fragrance profiles, their scent notes, and optional familiar scent inspirations.',
  alternates: {
    canonical: '/aromapick',
  },
  openGraph: {
    title: 'AromaPick — Find Your Fragrance | Deo Exotic Perfumers',
    description:
      'Explore fragrance profiles and notes from Deo Exotic.',
    url: 'https://deoexoticperfumes.vercel.app/aromapick',
    images: [
      {
        url: SITE_MEDIA.treasureBox,
        width: 1200,
        height: 630,
        alt: 'AromaPick fragrance profiles by Deo Exotic Perfumers',
      },
    ],
  },
};

export const dynamic = 'force-dynamic';

export default async function AromaPickPage() {
  const fragrances = await getAromaPickFragrances();
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'AromaPick' },
  ];

  return (
    <div className={aboutStyles.aboutPage}>
      <section className={aboutStyles.heroSection}>
        <div className="container">
          <Breadcrumbs items={breadcrumbs} />
          <span className={aboutStyles.eyebrow}>AromaPick Fragrance Guide</span>
          <DiffusionText as="h1" className={aboutStyles.heroTitle}>
            Find Your Fragrance
          </DiffusionText>
          <ScrollEncryptedText
            text="Explore our fragrance profiles, discover the notes, and find a scent that feels familiar."
            className={aboutStyles.heroLead}
            delay={0.15}
          />
        </div>
      </section>

      <section className={`${styles.catalogSection} section`}>
        <div className="container">
          <div className={styles.catalogHeader}>
            <h2 className={styles.catalogTitle}>Build Your Fragrance Set</h2>
            <Link href="/shop" className="btn btn-ghost">
              Explore the Shop
            </Link>
          </div>
          <AromaPickBuilder fragrances={fragrances} />
        </div>
      </section>
    </div>
  );
}
