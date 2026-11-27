import { Breadcrumbs } from '../components/Breadcrumbs';
import { DiffusionText } from '@/components/ui/diffusion-text';
import { ScrollEncryptedText } from '@/components/ui/scroll-encrypted-text';
import { FragranceFinderForm } from '@/components/finder/fragrance-finder-form';
import styles from '../about/about.module.css';

export const metadata = {
  title: 'AromaPick — Bespoke Attar Curation',
  description:
    'Curate your bespoke Indian attar set with AromaPick. Choose your fragrance persona, select olfactory notes, and build your handcrafted coffret at ₹999 per flacon.',
  alternates: {
    canonical: '/aromapick',
  },
  openGraph: {
    title: 'AromaPick — Bespoke Attar Curation | Deo Exotic Perfumers',
    description:
      'Step into our digital perfumery atelier. Select your persona and olfactory notes for real-time bespoke attar curation at ₹999 per flacon.',
    url: 'https://deoexoticperfumes.vercel.app/aromapick',
    images: [
      {
        url: '/images/Treasure-box.png',
        width: 1200,
        height: 630,
        alt: 'AromaPick Bespoke Attar Curation by Deo Exotic Perfumers',
      },
    ],
  },
};

export default function AromaPickPage() {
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
            text="Select your fragrance persona, explore pure botanical notes, and curate your personalized attar coffret in real time at ₹999 per flacon."
            className={styles.heroLead}
            delay={0.15}
          />
        </div>
      </section>

      <FragranceFinderForm />
    </div>
  );
}
