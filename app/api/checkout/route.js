import { NextResponse } from 'next/server';
import { auth } from '@/src/auth';
import { getDbProducts, createDbOrder } from '../../lib/db';
import { PAYMENT_METHODS } from '../../data/payment-methods';
import { PACKAGING_TIERS } from '../../../lib/data/scents';
import { logServerError } from '../../../src/lib/server-errors';
import { getAromaPickFragrances } from '@/src/lib/aromapick';
import { validateAromaPickBundle } from '@/src/lib/aromapick-order';
import { validateProductFragranceSelection } from '@/src/lib/product-fragrance-order';

const MAX_ORDER_ITEMS = 50;
const MAX_ITEM_QUANTITY = 100;

function isValidText(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
}

export async function POST(request) {
  try {
    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > 16 * 1024) {
      return NextResponse.json(
        { success: false, message: 'Order request is too large' },
        { status: 413 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid order request' },
        { status: 400 }
      );
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: 'Invalid order request' },
        { status: 400 }
      );
    }

    const { customerName, customerEmail, customerPhone, shippingAddress, items, totalAmount, paymentMethod } = body;
    const authenticatedEmail = (await auth())?.user?.email?.trim().toLowerCase();
    const normalizedEmail =
      typeof customerEmail === 'string' ? customerEmail.trim().toLowerCase() : '';

    if (authenticatedEmail && authenticatedEmail !== normalizedEmail) {
      return NextResponse.json(
        { success: false, message: 'Use the email address linked to your signed-in account.' },
        { status: 403 }
      );
    }

    if (
      !isValidText(customerName, 120) ||
      !isValidText(customerEmail, 254) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim()) ||
      !isValidText(customerPhone, 30) ||
      !/^[+\d\s()-]{7,20}$/.test(customerPhone.trim()) ||
      !isValidText(shippingAddress, 1000) ||
      !PAYMENT_METHODS.some((method) => method.id === paymentMethod) ||
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > MAX_ORDER_ITEMS ||
      !Number.isSafeInteger(totalAmount) ||
      totalAmount <= 0
    ) {
      return NextResponse.json(
        { success: false, message: 'Missing or invalid required order details' },
        { status: 400 }
      );
    }

    const catalog = await getDbProducts();
    const productsById = new Map(catalog.map((product) => [String(product.id), product]));
    const normalizedItems = [];
    let aromaPickCatalog;

    for (const item of items) {
      if (
        !item ||
        typeof item !== 'object' ||
        !isValidText(String(item.id ?? ''), 128) ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > MAX_ITEM_QUANTITY
      ) {
        return NextResponse.json(
          { success: false, message: 'One or more order items are invalid' },
          { status: 400 }
        );
      }

      if (item.isAromaPickBundle === true) {
        aromaPickCatalog ??= await getAromaPickFragrances();
        const bundle = validateAromaPickBundle(item, aromaPickCatalog);
        if (!bundle.success) {
          return NextResponse.json(
            { success: false, message: bundle.message },
            { status: 400 }
          );
        }
        normalizedItems.push(bundle.item);
        continue;
      }

      if (item.isCustomBundle === true) {
        const selectedProductIds = item.curatedProductIds;
        const packaging = PACKAGING_TIERS.find((tier) => tier.id === item.packagingTierId);
        if (
          item.quantity !== 1 ||
          !Array.isArray(selectedProductIds) ||
          selectedProductIds.length === 0 ||
          selectedProductIds.length > MAX_ITEM_QUANTITY ||
          new Set(selectedProductIds).size !== selectedProductIds.length ||
          !packaging
        ) {
          return NextResponse.json(
            { success: false, message: 'One or more order items are invalid' },
            { status: 400 }
          );
        }

        const curatedProducts = selectedProductIds.map((id) => productsById.get(String(id)));
        if (
          curatedProducts.some(
            (product) =>
              !product ||
              product.inStock === false ||
              product.currency !== 'INR' ||
              !Number.isSafeInteger(product.price) ||
              product.price <= 0
          )
        ) {
          return NextResponse.json(
            { success: false, message: 'One or more curated products are unavailable' },
            { status: 400 }
          );
        }

        const price =
          curatedProducts.reduce((sum, product) => sum + product.price, 0) + packaging.price;
        normalizedItems.push({
          id: item.id,
          name: `Curated Fragrance Set (${curatedProducts.length} Products)`,
          price,
          quantity: 1,
          isCustomBundle: true,
          packagingTier: packaging.name,
          curatedProducts: curatedProducts.map((product) => product.name),
        });
        continue;
      }

      const productId = item.productId || item.id;
      const product = productsById.get(String(productId));
      if (!product || product.in_stock === false || product.inStock === false) {
        return NextResponse.json(
          { success: false, message: 'One or more order items are unavailable' },
          { status: 400 }
        );
      }

      const sizes = Array.isArray(product.sizes) ? product.sizes : [];
      let variant = null;
      if (item.size !== undefined) {
        if (typeof item.size !== 'string' || item.size.length > 80) {
          return NextResponse.json(
            { success: false, message: 'One or more order items are invalid' },
            { status: 400 }
          );
        }
        variant = sizes.find((option) => option.size === item.size) || null;
        if (!variant && item.size !== product.size) {
          return NextResponse.json(
            { success: false, message: 'One or more order items are invalid' },
            { status: 400 }
          );
        }
      }

      const price = Number(variant?.price ?? product.price);
      if (!Number.isSafeInteger(price) || price <= 0) {
        return NextResponse.json(
          { success: false, message: 'One or more order items are unavailable' },
          { status: 400 }
        );
      }

      let fragranceDetails = {};
      if (product.fragranceSlots?.length > 0) {
        if (product.fragranceSlots.some((slot) => slot.source === 'aromapick')) {
          aromaPickCatalog ??= await getAromaPickFragrances();
        }
        const selection = validateProductFragranceSelection(
          product.fragranceSlots,
          aromaPickCatalog || [],
          {
            fragranceAudience: item.fragranceAudience,
            bottleSelections: item.bottleSelections,
          }
        );
        if (!selection.success) {
          return NextResponse.json(
            { success: false, message: selection.message },
            { status: 400 }
          );
        }
        fragranceDetails = {
          fragranceAudience: selection.audience,
          bottleSelections: selection.bottleSelections,
        };
      }

      normalizedItems.push({
        id: product.id,
        name: product.name,
        size: item.size,
        price,
        quantity: item.quantity,
        ...fragranceDetails,
      });
    }

    const calculatedTotal = normalizedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    if (!Number.isSafeInteger(calculatedTotal) || calculatedTotal !== totalAmount) {
      return NextResponse.json(
        { success: false, message: 'Your cart total changed. Please review your order.' },
        { status: 400 }
      );
    }

    const orderResult = await createDbOrder({
      customerName: customerName.trim(),
      customerEmail: normalizedEmail,
      accountEmail: authenticatedEmail || null,
      customerPhone,
      shippingAddress: shippingAddress.trim(),
      paymentMethod,
      items: normalizedItems,
      totalAmount: calculatedTotal,
    });

    return NextResponse.json({
      success: true,
      orderId: orderResult.orderId,
      totalAmount: calculatedTotal,
      paymentMethod,
      message: 'Order placed successfully. Thank you for choosing Deo Exotic Attar & Perfume.',
      contactEmail: 'deoexoticattalko@gmail.com'
    });
  } catch (error) {
    logServerError('Checkout request failed:', error);
    return NextResponse.json(
      { success: false, message: 'Unable to place your order right now. Please try again.' },
      { status: 500 }
    );
  }
}
