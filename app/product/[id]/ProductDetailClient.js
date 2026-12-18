'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatPrice } from '../../data/products';
import { ProductCard } from '../../components/ProductCard';
import { useCart } from '../../context/CartContext';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import { DiffusionText } from '@/components/ui/diffusion-text';
import { ScrollEncryptedText } from '@/components/ui/scroll-encrypted-text';
import { NotesAccordion } from '@/components/ui/notes-accordion';
import { EditorialIcon } from '@/components/ui/editorial-icon';
import { AROMAPICK_AUDIENCES } from '@/src/lib/aromapick-constants';
import styles from './product.module.css';

function getSelectionHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  }
  return (hash >>> 0).toString(36);
}

export default function ProductDetailClient({
  product,
  relatedProducts = [],
  aromaPickFragrances = [],
}) {
  const router = useRouter();
  const { addItem, setIsCartOpen } = useCart();

  const [selectedSize, setSelectedSize] = useState(
    product?.sizes?.[0] || { size: product?.size || '', price: product?.price || 0 }
  );
  const [selectedImage, setSelectedImage] = useState(product?.image || '');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('story');
  const [addedAnim, setAddedAnim] = useState(false);
  const [fragranceAudience, setFragranceAudience] = useState('');
  const [selectedBottleFragrances, setSelectedBottleFragrances] = useState([]);
  const fragranceSlots = Array.isArray(product?.fragranceSlots) ? product.fragranceSlots : [];
  const isFragranceSelectionComplete =
    fragranceSlots.length === 0 ||
    (Boolean(fragranceAudience) &&
      fragranceSlots.every((_, index) => Boolean(selectedBottleFragrances[index])));

  if (!product) {
    return (
      <div className={styles.notFound}>
        <div className="container">
          <h2>Fragrance Not Found</h2>
          <p>The artisan fragrance you are looking for may have been archived or is temporarily out of distillation.</p>
          <Link href="/shop" className="btn btn-primary" style={{ marginTop: 'var(--space-md)' }}>
            Explore All Fragrances
          </Link>
        </div>
      </div>
    );
  }

  const currentPrice = selectedSize?.price ?? product.price;
  const productTabs = [
    { id: 'story', label: 'The Scent Story', content: product.descriptionHtml },
    { id: 'ritual', label: 'Application Ritual', content: product.applicationText },
    { id: 'care', label: 'Packaging & Care', content: product.careText },
  ].filter((tab) => tab.content);
  const activeProductTab =
    productTabs.find((tab) => tab.id === activeTab) || productTabs[0];
  const productSpecs = [
    { icon: 'vessel', label: 'Distillation', value: product.distillation },
    { icon: 'hourglass', label: 'Longevity', value: product.longevity },
    { icon: 'leaf', label: 'Purity', value: product.purity },
    { icon: 'pin', label: 'Origin', value: product.origin },
    { icon: 'wind', label: 'Sillage', value: product.sillage },
  ].filter((spec) => spec.value);

  const createCartItem = () => {
    const bottleSelections = fragranceSlots.map((slot, bottleIndex) => {
      const selectedValue = selectedBottleFragrances[bottleIndex];
      if (slot.source === 'aromapick') {
        const fragrance = aromaPickFragrances.find((entry) => entry.id === selectedValue);
        return {
          bottleIndex,
          fragranceId: selectedValue,
          bottle: `Attar ${bottleIndex + 1}`,
          fragrance: fragrance?.name || '',
        };
      }
      return {
        bottleIndex,
        manualFragrance: selectedValue,
        bottle: `Attar ${bottleIndex + 1}`,
        fragrance: selectedValue,
      };
    });
    const selectionKey = JSON.stringify([
      selectedSize.size,
      fragranceAudience,
      bottleSelections.map(({ bottleIndex, fragranceId, manualFragrance }) => ({
        bottleIndex,
        fragranceId,
        manualFragrance,
      })),
    ]);

    return {
      ...product,
      id: fragranceSlots.length
        ? `${String(product.id).slice(0, 100)}-${getSelectionHash(selectionKey)}`
        : `${product.id}-${selectedSize.size}`,
      productId: product.id,
      name: selectedSize.size ? `${product.name} (${selectedSize.size})` : product.name,
      price: currentPrice,
      selectedSize: selectedSize.size,
      ...(fragranceSlots.length > 0
        ? {
            fragranceAudience,
            bottleSelections: bottleSelections.map(
              ({ bottleIndex, fragranceId, manualFragrance }) => ({
                bottleIndex,
                ...(fragranceId ? { fragranceId } : {}),
                ...(manualFragrance ? { manualFragrance } : {}),
              })
            ),
            bottleChoices: bottleSelections.map(({ bottle, fragrance }) => ({
              bottle,
              fragrance,
            })),
          }
        : {}),
    };
  };

  const handleAddToCart = () => {
    if (!isFragranceSelectionComplete) return;
    addItem(createCartItem(), quantity);

    setIsCartOpen(true);
    setAddedAnim(true);
    setTimeout(() => setAddedAnim(false), 1800);
  };

  const handleBuyNow = () => {
    if (!isFragranceSelectionComplete) return;
    addItem(createCartItem(), quantity);
    router.push('/checkout');
  };

  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'Shop', href: '/shop' },
    { label: product.category, href: `/shop?category=${encodeURIComponent(product.category)}` },
    { label: product.name },
  ];

  return (
    <div className={styles.productPage}>
      <div className="container">
        {/* Breadcrumb */}
        <Breadcrumbs items={breadcrumbs} />

        <div className={styles.grid}>
          {/* Gallery */}
          <div className={styles.galleryWrapper}>
            <div className={styles.mainImageWrapper}>
              {selectedImage ? (
                <Image
                  src={selectedImage}
                  alt={`${product.name} — Luxury handcrafted ${product.category} flacon`}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className={styles.mainImage}
                />
              ) : (
                <div className={styles.imageUnavailable}>{product.name}</div>
              )}
              {product.badge && <span className={styles.badge}>{product.badge}</span>}
              {product.purity && <div className={styles.purityTag}>{product.purity}</div>}
            </div>

            {product.gallery && product.gallery.length > 1 && (
              <div className={styles.thumbnails}>
                {product.gallery.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`${styles.thumbnailBtn} ${selectedImage === img ? styles.activeThumbnail : ''}`}
                    onClick={() => setSelectedImage(img)}
                    aria-label={`View photo ${i + 1} of ${product.name}`}
                  >
                    <Image
                      src={img}
                      alt={`${product.name} detailed flacon photo ${i + 1}`}
                      fill
                      loading="lazy"
                      sizes="80px"
                      style={{ objectFit: 'contain', padding: '4px' }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className={styles.details}>
            <span className={styles.category}>{product.category}</span>
            <DiffusionText as="h1" className={styles.title}>
              {product.name}
            </DiffusionText>
            <ScrollEncryptedText
              text={product.tagline || product.description}
              className={styles.tagline}
              delay={0.15}
            />

            <div className={styles.priceRow}>
              <span className={styles.price}>{formatPrice(currentPrice, product.currency)}</span>
              {selectedSize?.compareAtPrice && (
                <del className={styles.originalPrice}>
                  {formatPrice(selectedSize.compareAtPrice, product.currency)}
                </del>
              )}
              <span className={styles.taxNote}>Taxes included. Complimentary shipping on all prepaid orders.</span>
            </div>

            {/* Sizes */}
            {product.sizes && product.sizes.length > 0 && (
              <div className={styles.sizeSection}>
                <label className={styles.sectionLabel}>Select Flacon Size:</label>
                <div className={styles.sizeOptions}>
                  {product.sizes.map((s) => (
                    <button
                      key={s.size}
                      type="button"
                      className={`${styles.sizeBtn} ${selectedSize.size === s.size ? styles.selectedSize : ''}`}
                      onClick={() => setSelectedSize(s)}
                    >
                      <span className={styles.sizeVol}>{s.size}</span>
                      <span className={styles.sizeLabel}>
                        {s.label || formatPrice(s.price, product.currency)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {fragranceSlots.length > 0 && (
              <section className={styles.fragranceSelection} aria-labelledby="fragrance-selection-title">
                <h2 className={styles.fragranceSelectionTitle} id="fragrance-selection-title">
                  Choose your fragrances
                </h2>
                <p className={styles.fragranceSelectionDescription}>
                  Select who the attars are for, then choose a fragrance for each bottle.
                </p>
                <div className={styles.fragranceField}>
                  <label className={styles.sectionLabel} htmlFor="fragrance-audience">
                    Fragrance audience
                  </label>
                  <select
                    id="fragrance-audience"
                    className={styles.fragranceSelect}
                    value={fragranceAudience}
                    onChange={(event) => {
                      setFragranceAudience(event.target.value);
                      setSelectedBottleFragrances([]);
                    }}
                    required
                  >
                    <option value="">Choose an audience</option>
                    {AROMAPICK_AUDIENCES.map((audience) => (
                      <option key={audience.value} value={audience.value}>
                        {audience.label}
                      </option>
                    ))}
                  </select>
                </div>
                {fragranceAudience &&
                  fragranceSlots.map((slot, index) => {
                    const options =
                      slot.source === 'aromapick'
                        ? aromaPickFragrances.filter((fragrance) =>
                            fragrance.audienceCategories.includes(fragranceAudience)
                          )
                        : slot.manualOptions;
                    return (
                      <div className={styles.fragranceField} key={`${index}-${slot.source}`}>
                        <label className={styles.sectionLabel} htmlFor={`bottle-fragrance-${index}`}>
                          Attar {index + 1}
                        </label>
                        <select
                          id={`bottle-fragrance-${index}`}
                          className={styles.fragranceSelect}
                          value={selectedBottleFragrances[index] || ''}
                          onChange={(event) =>
                            setSelectedBottleFragrances((current) => {
                              const next = [...current];
                              next[index] = event.target.value;
                              return next;
                            })
                          }
                          required
                          disabled={options.length === 0}
                        >
                          <option value="">
                            {options.length > 0 ? 'Choose a fragrance' : 'No fragrances available'}
                          </option>
                          {slot.source === 'aromapick'
                            ? options.map((fragrance) => (
                                <option key={fragrance.id} value={fragrance.id}>
                                  {fragrance.name}
                                  {fragrance.similarTo
                                    ? ` — Smells similar to ${fragrance.similarTo}`
                                    : ''}
                                </option>
                              ))
                            : options.map((fragrance) => (
                                <option key={fragrance} value={fragrance}>
                                  {fragrance}
                                </option>
                              ))}
                        </select>
                        {options.length === 0 && (
                          <p className={styles.fragranceSelectionHint} role="status">
                            No fragrances are listed for this bottle and audience yet.
                          </p>
                        )}
                      </div>
                    );
                  })}
                {!isFragranceSelectionComplete && (
                  <p className={styles.fragranceSelectionHint} aria-live="polite">
                    Choose an audience and a fragrance for every bottle to continue.
                  </p>
                )}
              </section>
            )}

            {/* Quantity and Actions */}
            <div className={styles.actionsGroup}>
              <div className={styles.quantityPicker}>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className={styles.qtyBtn}
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span className={styles.qtyValue}>{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(quantity + 1)}
                  className={styles.qtyBtn}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={!isFragranceSelectionComplete}
                className={`btn btn-primary ${styles.addToCartBtn} ${addedAnim ? styles.buttonAdded : ''}`}
                onClick={handleAddToCart}
                id="product-add-to-cart"
              >
                {addedAnim
                  ? 'Added to Bag'
                  : `Add to Bag · ${formatPrice(currentPrice * quantity, product.currency)}`}
              </button>
            </div>

            <button
              type="button"
              disabled={!isFragranceSelectionComplete}
              className={`btn btn-secondary ${styles.buyNowBtn}`}
              onClick={handleBuyNow}
              id="product-buy-now"
            >
              Order with 1-Click Checkout
            </button>

            {/* Olfactory Notes Pyramid */}
            {product.notes && (
              <NotesAccordion notes={product.notes} />
            )}

            {/* Highlights Grid */}
            {productSpecs.length > 0 && (
              <div className={styles.specGrid}>
                {productSpecs.map((spec) => (
                  <div className={styles.specItem} key={spec.label}>
                    <EditorialIcon name={spec.icon} className={styles.specIcon} />
                    <span className={styles.specTitle}>{spec.label}</span>
                    <span className={styles.specVal}>{spec.value}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Accordion / Tabs */}
            {activeProductTab && (
              <div className={styles.tabsSection}>
                <div className={styles.tabHeaders}>
                  {productTabs.map((tab) => (
                    <button
                      type="button"
                      key={tab.id}
                      className={`${styles.tabHeader} ${activeProductTab.id === tab.id ? styles.activeTab : ''}`}
                      onClick={() => setActiveTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className={styles.tabContent}>
                  {activeProductTab.id === 'story' ? (
                    <div className={styles.tabPane}>
                      <div
                        className={styles.productDescription}
                        dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
                      />
                    </div>
                  ) : (
                    <div className={styles.tabPane}>
                      <p>{activeProductTab.content}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Customer Testimonials for this product */}
        {product.reviews && product.reviews.length > 0 && (
          <section className={styles.reviewsSection}>
            <h2 className={styles.reviewsHeading}>Connoisseur Experiences</h2>
            <div className={styles.reviewsGrid}>
              {product.reviews.map((rev, i) => (
                <div key={i} className={styles.reviewCard}>
                  <p className={styles.reviewRating}>Rating {rev.rating} out of 5</p>
                  <p className={styles.reviewComment}>&ldquo;{rev.comment}&rdquo;</p>
                  <div className={styles.reviewAuthor}>
                    <strong>{rev.author}</strong> • <span>Verified Connoisseur</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className={styles.relatedSection}>
            <div className={styles.relatedHeader}>
              <h2>You May Also Cherish</h2>
              <Link href="/shop" className="btn btn-ghost">Explore All</Link>
            </div>
            <div className={styles.relatedGrid}>
              {relatedProducts.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
