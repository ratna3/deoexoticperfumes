import Image from 'next/image';
import Link from 'next/link';
import { ProductCard } from './components/ProductCard';
import { RevealWrapper } from './components/RevealWrapper';
import { DiffusionText } from '@/components/ui/diffusion-text';
import { ScrollEncryptedText } from '@/components/ui/scroll-encrypted-text';
import { ParallaxGrid } from '@/components/ui/parallax-grid';
import { getDbProducts } from './lib/db';
import { SITE_MEDIA } from '@/lib/data/media';
import { COCREATE_HIGHLIGHTS, COCREATE_GALLERY } from '@/lib/data/cocreate';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Handcrafted Luxury Attars & Exotic Perfumes',
  description: 'Experience pure, alcohol-free Indian attars, rare oud perfumes, and natural dhoop cones hydro-distilled in traditional copper degs by Deo Exotic.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Deo Exotic Attar & Perfume — Handcrafted Luxury Fragrances',
    description: 'Handcrafted attars, rare oud flacons, and artisan dhoop cones distilled through centuries-old Indian tradition.',
    url: 'https://deoexoticperfumes.vercel.app',
    images: [
      {
        url: SITE_MEDIA.treasureBox,
        width: 1200,
        height: 630,
        alt: 'Deo Exotic Handcrafted Luxury Fragrances and Crystal Flacons',
      },
    ],
  },
};

export default async function Home() {
  const allProducts = await getDbProducts();
  const featured = allProducts.filter((p) => p.featured || p.badge === 'Bestseller');
  const remaining = allProducts.filter((p) => !featured.some((f) => f.id === p.id));

  return (
    <RevealWrapper>
      {/* ── Hero ──────────────────────────────────────── */}
      <section className={styles.hero} id="hero">
        <div className={styles.heroBackground}>
          <Image
            src={SITE_MEDIA.treasureBox}
            alt="Handcrafted luxury velvet-lined treasure chest containing crystal flacons of pure attar oil"
            fill
            priority
            sizes="100vw"
            style={{ objectFit: 'cover', objectPosition: 'center 40%' }}
          />
          <div className={styles.heroOverlay} />
        </div>

        <div className={`${styles.heroContent} container`}>
          <div className={styles.heroText}>
            <DiffusionText as="h1" className={styles.heroTitle} delay={0.1}>
              The Art of Pure Fragrance
            </DiffusionText>
            <ScrollEncryptedText
              text="Handcrafted attars and exotic perfumes distilled through centuries-old tradition. Every drop, a legacy."
              className={styles.heroSub}
              delay={0.3}
            />
            <div className={`${styles.heroActions} reveal reveal-delay-2`}>
              <Link href="/shop" className="btn btn-primary" id="hero-explore-collection">
                Explore the Collection
              </Link>
              <Link href="/about" className="btn btn-ghost" id="hero-our-story">
                Our Story
              </Link>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className={styles.scrollIndicator}>
          <div className={styles.scrollLine} />
        </div>
      </section>

      {/* ── Brand Values ─────────────────────────────── */}
      <section className={`${styles.values} section`} id="values">
        <div className="container">
          <div className={styles.valuesGrid}>
            {[
              { number: '100%', label: 'Pure & Natural', desc: 'Zero alcohol, zero chemical additives. Only nature\'s most noble botanicals.' },
              { number: '500+', label: 'Years of Tradition', desc: 'Ancient deg-bhapka copper hydro-distillation preserved across generations.' },
              { number: '40+', label: 'Exotic Formulations', desc: 'Each flacon cured in aged kupis with rare resins sourced from Kannauj and beyond.' },
            ].map((v, i) => (
              <div key={i} className={`${styles.valueItem} reveal reveal-delay-${i + 1}`}>
                <span className={styles.valueNumber}>{v.number}</span>
                <DiffusionText as="h3" className={styles.valueLabel} blurLevel="body">
                  {v.label}
                </DiffusionText>
                <p className={styles.valueDesc}>{v.desc}</p>
              </div>
            ))}
          </div>

          <div className={`${styles.makeInIndiaStrip} reveal`}>
            <div className={styles.makeInIndiaBadge}>
              <Image
                src="/makeinindialogo.svg"
                alt="Make in India"
                width={132}
                height={60}
                unoptimized
                className={styles.makeInIndiaLogo}
              />
            </div>
            <div className={styles.makeInIndiaText}>
              <span className={styles.makeInIndiaEyebrow}>Heritage Craftsmanship</span>
              <p className={styles.makeInIndiaDesc}>
                Proudly hydro-distilled and hand-bottled in Kannauj, India using authentic copper deg-bhapka stills.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Featured Products ────────────────────────── */}
      <section className="section" id="featured-products">
        <div className="container">
          <div className={`${styles.sectionHeader} reveal`}>
            <DiffusionText as="h2" className={styles.sectionTitle}>
              Our Master Distillations
            </DiffusionText>
            <Link href="/shop" className="btn btn-ghost">View All Fragrances</Link>
          </div>

          <ParallaxGrid className={styles.productGrid} amplitude={25}>
            {featured.slice(0, 4).map((product, i) => (
              <ProductCard key={product.id} product={product} index={i} />
            ))}
          </ParallaxGrid>
        </div>
      </section>

      {/* ── Fragrance Note Concierge ──────────────────────────────── */}
      <section className={`${styles.fragranceNode} section`} id="fragrance-node-selection">
        <div className="container">
          <div className={`${styles.fragranceNodeInner} reveal`}>
            <DiffusionText as="h2" className={styles.fragranceNodeTitle}>
              Choose a Note You Already Love
            </DiffusionText>
            <ScrollEncryptedText
              text="Not sure how a fragrance will smell? Start with fragrance notes you enjoy, then explore matching attars and curate a bespoke set."
              className={styles.fragranceNodeDesc}
            />
            <div className={styles.fragranceNodeButtons}>
              <Link
                href="https://deoexoticperfumes.vercel.app/aromapick"
                className="btn btn-primary"
                id="fragrance-node-click-here"
              >
                Click here to find your fragrance
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── The Craft Split Section ──────────────────── */}
      <section className={`${styles.craft} section`} id="the-craft">
        <div className={`${styles.craftInner} container`}>
          <div className={`${styles.craftImage} reveal`}>
            <Image
              src={SITE_MEDIA.exoticBox}
              alt="Artisan coffret gift box containing five rare perfume flacons by Deo Exotic"
              width={600}
              height={600}
              sizes="(max-width: 768px) 100vw, 50vw"
              loading="lazy"
              style={{ objectFit: 'cover', width: '100%', height: 'auto' }}
            />
          </div>
          <div className={styles.craftText}>
            <DiffusionText as="h2" className={styles.craftTitle}>
              Distilled by Hand, Worn with Pride
            </DiffusionText>
            <ScrollEncryptedText
              text="Each attar in our collection is distilled using the traditional deg-bhapka method — a centuries-old technique where flowers, herbs, and woods are slow-cooked in copper stills over sandalwood oil. No alcohol. No shortcuts. Just the pure essence of nature, concentrated into a single, precious drop."
              className={styles.craftDesc}
              delay={0.15}
            />
            <ScrollEncryptedText
              text="Our artisans in Kannauj — the perfume capital of India — carry forward a tradition that dates back to the Mughal era. Every bottle is a testament to patience: some blends take over three days to distill."
              className={styles.craftDesc}
              delay={0.25}
            />
            <Link href="/about" className="btn btn-secondary reveal reveal-delay-3" id="home-discover-heritage">
              Discover Our Heritage
            </Link>
          </div>
        </div>
      </section>

      {/* ── Global Recognition: CoCreate Las Vegas ─────── */}
      <section className={`${styles.recognition} section`} id="global-recognition">
        <div className="container">
          <div className={`${styles.recognitionHero} reveal`}>
            <div className={styles.recognitionPosterWrap}>
              <Image
                src={SITE_MEDIA.cocreatePoster}
                alt="Alibaba.com CoCreate Pitch 2025 Official Poster — Las Vegas, Nevada, US"
                width={1024}
                height={620}
                sizes="(max-width: 900px) 100vw, 46vw"
                className={styles.recognitionPosterImg}
              />
            </div>

            <div className={styles.recognitionHeader}>
              <span className={styles.recognitionEyebrow}>
                Las Vegas, Nevada, US • Top 70 Global Semifinalist
              </span>
              <DiffusionText as="h2" className={styles.recognitionTitle}>
                Climbed to the Top 70 Among 10,000+ Global Startups
              </DiffusionText>
              <ScrollEncryptedText
                text="Competing against more than 10,000 startups and businesses in Las Vegas, Nevada, US, Deo Exotic Perfumers earned a place in the Official Top 70 — bringing Indian attar heritage to the global stage."
                className={styles.recognitionDesc}
              />
            </div>
          </div>

          <div className={`${styles.recognitionGrid} reveal`}>
            {[COCREATE_HIGHLIGHTS.pitching, COCREATE_HIGHLIGHTS.certificate].map((item) => (
              <figure key={item.src} className={styles.recognitionCard}>
                <div className={styles.recognitionMedia}>
                  <Image
                    src={item.src}
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className={styles.recognitionImg}
                  />
                  <span className={styles.recognitionBadge}>{item.badge}</span>
                </div>
                <figcaption className={styles.recognitionCaption}>{item.caption}</figcaption>
              </figure>
            ))}
          </div>
        </div>

        <div className={styles.carouselViewport} aria-label="CoCreate Las Vegas 2025 photo gallery">
          <div className={styles.carouselTrack}>
            {[...COCREATE_GALLERY, ...COCREATE_GALLERY].map((photo, idx) => (
              <div key={`${photo.src}-${idx}`} className={styles.carouselSlide}>
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  sizes="(max-width: 768px) 75vw, 420px"
                  className={styles.carouselImg}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── More Products ────────────────────────────── */}
      <section className="section" id="more-products">
        <div className="container">
          <div className={`${styles.sectionHeader} reveal`}>
            <DiffusionText as="h2" className={styles.sectionTitle}>
              Complete Vault Collection
            </DiffusionText>
            <Link href="/collections" className="btn btn-ghost">Explore Curations</Link>
          </div>

          <ParallaxGrid className={styles.productGrid} amplitude={25}>
            {(remaining.length > 0 ? remaining : allProducts).slice(0, 4).map((product, i) => (
              <ProductCard key={product.id} product={product} index={i} />
            ))}
          </ParallaxGrid>
        </div>
      </section>

      {/* ── Newsletter / Atelier Concierge ─────────────────────────── */}
      <section className={`${styles.cta} section`} id="newsletter">
        <div className="container">
          <div className={`${styles.ctaInner} reveal`}>
            <DiffusionText as="h2" className={styles.ctaTitle}>
              Join the Deo Exotic Circle
            </DiffusionText>
            <ScrollEncryptedText
              text="Receive private invitations to limited seasonal distillations, rare reserve flacons, and bespoke perfume advice."
              className={styles.ctaDesc}
            />
            <form
              className={styles.ctaForm}
              action={`mailto:deoexoticattalko@gmail.com`}
              method="GET"
            >
              <input
                type="email"
                name="body"
                placeholder="Enter your email for private reserves"
                className="input"
                required
                id="newsletter-email"
                aria-label="Email address for fragrance newsletter"
              />
              <button type="submit" className="btn btn-primary" id="newsletter-submit">
                Subscribe
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* ── Brand Collaboration ────────────────────────────────────── */}
      <section className={`${styles.collab} section`} id="brand-collaboration">
        <div className="container">
          <div className={`${styles.collabInner} reveal`}>
            <DiffusionText as="h2" className={styles.collabTitle}>
              A Collaboration of Master Perfumers
            </DiffusionText>
            <ScrollEncryptedText
              text="Together with Balaji Vishwanath Perfumes, we bring you exceptional fragrances sourced directly from Kannauj's finest perfumers."
              className={styles.collabDesc}
            />
            <div className={styles.collabLogos}>
              <div className={styles.collabLogo}>
                <Image
                  src="/BVaroma.svg"
                  alt="Balaji Vishwanath Perfumes logo"
                  width={200}
                  height={200}
                  className={styles.collabLogoImage}
                />
                <p className={styles.collabBrandName}>Balaji Vishwanath Perfumes</p>
              </div>
            </div>
            <p className={styles.collabNote}>
              Together, we bring you attars distilled with centuries of Kannauj heritage — pure, alcohol-free, and crafted by hand.
            </p>
          </div>
        </div>
      </section>
    </RevealWrapper>
  );
}
