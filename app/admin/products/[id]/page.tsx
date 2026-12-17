import { notFound, redirect } from 'next/navigation';
import { getVerifiedAdminSession } from '@/src/lib/admin-auth';
import { getAdminProductDetail } from '@/src/lib/admin-queries';
import { ProductForm } from '@/components/admin/product-form';
import type {
  PRODUCT_CATEGORIES,
  PRODUCT_CURRENCIES,
  PRODUCT_STATUSES,
} from '@/src/lib/validation/product';

export const dynamic = 'force-dynamic';

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await getVerifiedAdminSession();
  if (!admin) {
    redirect('/admin/login');
  }

  const { id } = await params;
  const product = await getAdminProductDetail(id);
  if (!product) {
    notFound();
  }

  return (
    <ProductForm
      initialData={{
        id: product.id,
        title: product.title,
        subtitle: product.subtitle,
        slug: product.slug,
        descriptionHtml: product.descriptionHtml,
        applicationText: product.applicationText,
        careText: product.careText,
        notesTop: product.notesTop,
        notesHeart: product.notesHeart,
        notesBase: product.notesBase,
        distillation: product.distillation,
        longevity: product.longevity,
        sillage: product.sillage,
        origin: product.origin,
        purity: product.purity,
        basePrice: product.basePrice,
        currency: product.currency as (typeof PRODUCT_CURRENCIES)[number],
        status: product.status as (typeof PRODUCT_STATUSES)[number],
        category: product.category as (typeof PRODUCT_CATEGORIES)[number],
        badge: product.badge,
        featured: product.featured,
        showCompositionPyramid: product.showCompositionPyramid,
        fragranceSlots: product.fragranceSlots,
        images: product.images.map((img) => ({
          id: img.id,
          url: img.url,
          blobPathname: img.blobPathname,
          altText: img.altText,
          position: img.position,
        })),
        variants: product.variants.map((v) => ({
          id: v.id,
          name: v.name,
          value: v.value,
          sku: v.sku,
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          stock: v.stock,
          position: v.position,
        })),
      }}
    />
  );
}
