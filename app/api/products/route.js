import { NextResponse } from 'next/server';
import { getDbProducts } from '../../lib/db';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawCategory = searchParams.get('category');
    if (rawCategory && rawCategory.length > 60) {
      return NextResponse.json(
        { success: false, error: 'Invalid category parameter.' },
        { status: 400 }
      );
    }
    const category = rawCategory ? rawCategory.trim() : null;
    const products = await getDbProducts(category);

    return NextResponse.json(
      { success: true, count: products.length, products },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    );
  } catch (error) {
    console.error('Product catalogue request failed:', error);
    return NextResponse.json(
      { success: false, error: 'Unable to load products right now.' },
      { status: 500 }
    );
  }
}
