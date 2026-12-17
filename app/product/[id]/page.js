import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getDbProductById, getDbProducts } from '../../lib/db';
import { getAromaPickFragrances } from '@/src/lib/aromapick';
import { ProductDetailSkeleton } from '../../components/Skeleton';
import ProductDetailClient from './ProductDetailClient';

export const dynamic = 'force-dynamic';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://deoexoticperfumes.vercel.app';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const product = await getDbProductById(id);

  if (!product) {
    return {
      title: 'Fragrance Not Found | Deo Exotic Attar & Perfume',
      description: 'The requested fragrance could not be located in our vault catalogue.',
    };
  }

  const title = `${product.name} — Handcrafted ${product.category} | Deo Exotic`;
  const description = product.tagline || product.description;
  const imageUrl = product.image
    ? product.image.startsWith('http')
      ? product.image
      : `${siteUrl}${product.image}`
    : null;

  return {
    title,
    description,
    alternates: {
      canonical: `/product/${product.id}`,
    },
    openGraph: {
      title,
      description,
      url: `${siteUrl}/product/${product.id}`,
      type: 'article',
      ...(imageUrl
        ? {
            images: [
              {
                url: imageUrl,
                width: 1000,
                height: 1000,
                alt: `${product.name} Luxury Flacon`,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

export default async function ProductDetailPage({ params }) {
  const { id } = await params;
  const product = await getDbProductById(id);

  if (!product) {
    notFound();
  }

  const aromaPickFragrances = product.fragranceSlots.some(
    (slot) => slot.source === 'aromapick'
  )
    ? await getAromaPickFragrances()
    : [];
  const catalog = await getDbProducts();
  const relatedProducts = catalog
    .filter((candidate) => candidate.id !== product.id)
    .sort(
      (a, b) =>
        Number(b.category === product.category) - Number(a.category === product.category)
    )
    .slice(0, 3);
  const imageUrl = product.image
    ? product.image.startsWith('http')
      ? product.image
      : `${siteUrl}${product.image}`
    : null;

  const productJsonLd = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    ...(imageUrl ? { image: [imageUrl] } : {}),
    description: product.description || product.tagline,
    sku: `DEO-${product.id}`,
    brand: {
      '@type': 'Brand',
      name: 'Deo Exotic Attar & Perfume',
    },
    offers: {
      '@type': 'Offer',
      url: `${siteUrl}/product/${product.id}`,
      priceCurrency: product.currency,
      price: product.price,
      itemCondition: 'https://schema.org/NewCondition',
      availability: product.inStock !== false
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: 'Deo Exotic',
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <Suspense fallback={<ProductDetailSkeleton />}>
        <ProductDetailClient
          product={product}
          relatedProducts={relatedProducts}
          aromaPickFragrances={aromaPickFragrances}
        />
      </Suspense>
    </>
  );
}
