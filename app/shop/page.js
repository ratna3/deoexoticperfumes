import { getDbProducts } from '../lib/db';
import { ShopClient } from './ShopClient';
import { SITE_MEDIA } from '@/lib/data/media';

export const metadata = {
  title: 'Shop Handcrafted Fragrances & Attars | Deo Exotic',
  description: 'Explore our complete vault of pure Indian attars, exotic perfumes, rare oud flacons, natural dhoop cones, and coffret gift sets. Hand-distilled in copper degs.',
  alternates: {
    canonical: '/shop',
  },
  openGraph: {
    title: 'Shop Handcrafted Fragrances & Attars | Deo Exotic',
    description: 'Centuries of Indian fragrance heritage. Browse pure attars, rare perfumes, and exotic incense.',
    url: 'https://deoexoticperfumes.vercel.app/shop',
    images: [
      {
        url: SITE_MEDIA.treasureBox,
        width: 1200,
        height: 630,
        alt: 'Deo Exotic Handcrafted Fragrance Collection',
      },
    ],
  },
};

export default async function ShopPage({ searchParams }) {
  const resolvedParams = searchParams ? await searchParams : {};
  const initialCategory = resolvedParams.category || 'All';

  const products = await getDbProducts();
  const categories = ['All', ...new Set(products.map((product) => product.category))];

  return (
    <ShopClient
      initialProducts={products}
      categories={categories}
      initialCategory={initialCategory}
    />
  );
}
