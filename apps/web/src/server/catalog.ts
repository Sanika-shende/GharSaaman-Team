import { and, asc, desc, eq, gte, inArray, like, lte, or, sql, type SQL } from 'drizzle-orm';
import type { CoverageSpec, FinishType, ProductLite } from '@gs/room-model';
import { db, schema } from './db';
import { json } from './http';

export type ProductRow = typeof schema.products.$inferSelect;

export interface ProductDTO {
  id: string;
  slug: string;
  title: string;
  description: string;
  brand: string | null;
  sellerId: string;
  categoryId: string;
  kind: ProductRow['kind'];
  pricePaise: number;
  mrpPaise: number;
  unit: string;
  width: number;
  depth: number;
  height: number;
  shape: string;
  color: string;
  variants: { name: string; hex: string }[];
  material: string | null;
  finishType: FinishType | null;
  coverage: CoverageSpec | null;
  wallMounted: boolean;
  model3dUrl: string | null;
  usdzUrl: string | null;
  images: string[];
  stock: number;
  leadTimeDays: number;
  status: ProductRow['status'];
  styleTags: string[];
  ratingAvg: number;
  ratingCount: number;
  categorySlug?: string;
  sellerName?: string;
}

export function toDTO(p: ProductRow, extra: { categorySlug?: string; sellerName?: string } = {}): ProductDTO {
  const images = json<string[]>(p.images, []);
  return {
    ...p,
    variants: json(p.variants, []),
    finishType: (p.finishType as FinishType) ?? null,
    coverage: json<CoverageSpec | null>(p.coverage, null),
    images: images.length ? images : [`/api/products/${p.id}/thumb.svg`],
    styleTags: p.styleTags ? p.styleTags.split(',').filter(Boolean) : [],
    ...extra,
  };
}

export function toLite(p: ProductDTO): ProductLite {
  return {
    id: p.id,
    title: p.title,
    sellerId: p.sellerId,
    categorySlug: p.categorySlug ?? '',
    kind: p.kind,
    pricePaise: p.pricePaise,
    width: p.width,
    depth: p.depth,
    height: p.height,
    shape: p.shape,
    color: p.color,
    finishType: p.finishType ?? undefined,
    coverage: p.coverage ?? undefined,
    wallMounted: p.wallMounted,
    styleTags: p.styleTags,
  };
}

export interface SearchParams {
  q?: string;
  category?: string;
  kind?: string;
  style?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  maxWidth?: number;
  maxDepth?: number;
  finishType?: string;
  inStock?: boolean;
  has3d?: boolean;
  sellerId?: string;
  sort?: 'relevance' | 'price_asc' | 'price_desc' | 'rating' | 'new';
  page?: number;
  pageSize?: number;
  ids?: string[];
  includeAllStatuses?: boolean;
}

export async function searchProducts(p: SearchParams) {
  const conds: SQL[] = [];
  if (!p.includeAllStatuses) conds.push(eq(schema.products.status, 'APPROVED'));
  if (p.ids?.length) conds.push(inArray(schema.products.id, p.ids));
  if (p.q) {
    const terms = p.q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);
    for (const t of terms) {
      const pat = `%${t}%`;
      conds.push(
        or(
          like(sql`lower(${schema.products.title})`, pat),
          like(sql`lower(${schema.products.description})`, pat),
          like(sql`lower(${schema.products.styleTags})`, pat),
          like(sql`lower(${schema.products.material})`, pat),
          like(sql`lower(${schema.products.brand})`, pat),
        )!,
      );
    }
  }
  let categorySlug: string | undefined;
  if (p.category) {
    const cat = await db.query.categories.findFirst({ where: eq(schema.categories.slug, p.category) });
    if (!cat) return { items: [], total: 0, page: 1, pageSize: p.pageSize ?? 24, facets: emptyFacets() };
    categorySlug = cat.slug;
    const kids = await db.select({ id: schema.categories.id }).from(schema.categories).where(eq(schema.categories.parentId, cat.id));
    conds.push(inArray(schema.products.categoryId, [cat.id, ...kids.map((k) => k.id)]));
  }
  if (p.kind) conds.push(eq(schema.products.kind, p.kind as ProductRow['kind']));
  if (p.style) conds.push(like(schema.products.styleTags, `%${p.style}%`));
  if (p.color) conds.push(eq(schema.products.color, p.color));
  if (p.finishType) conds.push(eq(schema.products.finishType, p.finishType));
  if (p.minPrice != null) conds.push(gte(schema.products.pricePaise, p.minPrice));
  if (p.maxPrice != null) conds.push(lte(schema.products.pricePaise, p.maxPrice));
  if (p.maxWidth != null) conds.push(lte(schema.products.width, p.maxWidth));
  if (p.maxDepth != null) conds.push(lte(schema.products.depth, p.maxDepth));
  if (p.inStock) conds.push(gte(schema.products.stock, 1));
  if (p.has3d) conds.push(sql`${schema.products.model3dUrl} is not null`);
  if (p.sellerId) conds.push(eq(schema.products.sellerId, p.sellerId));
  const where = conds.length ? and(...conds) : undefined;

  const order =
    p.sort === 'price_asc'
      ? [asc(schema.products.pricePaise)]
      : p.sort === 'price_desc'
        ? [desc(schema.products.pricePaise)]
        : p.sort === 'rating'
          ? [desc(schema.products.ratingAvg), desc(schema.products.ratingCount)]
          : p.sort === 'new'
            ? [desc(schema.products.createdAt)]
            : [desc(schema.products.ratingCount), asc(schema.products.title)];

  const pageSize = Math.min(100, Math.max(1, p.pageSize ?? 24));
  const page = Math.max(1, p.page ?? 1);
  try {
    const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(schema.products).where(where);
    const rows = await db
      .select({ p: schema.products, catSlug: schema.categories.slug, sellerName: schema.sellers.businessName })
      .from(schema.products)
      .innerJoin(schema.categories, eq(schema.categories.id, schema.products.categoryId))
      .innerJoin(schema.sellers, eq(schema.sellers.id, schema.products.sellerId))
      .where(where)
      .orderBy(...order)
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    const facetRows = await db
      .select({ color: schema.products.color, styleTags: schema.products.styleTags, price: schema.products.pricePaise })
      .from(schema.products)
      .where(where);
    const facets = emptyFacets();
    for (const r of facetRows) {
      facets.colors[r.color] = (facets.colors[r.color] ?? 0) + 1;
      for (const t of r.styleTags.split(',').filter(Boolean)) facets.styles[t] = (facets.styles[t] ?? 0) + 1;
      facets.minPrice = Math.min(facets.minPrice, r.price);
      facets.maxPrice = Math.max(facets.maxPrice, r.price);
    }
    if (!facetRows.length) {
      facets.minPrice = 0;
      facets.maxPrice = 0;
    }

    return {
      items: rows.map((r) => toDTO(r.p, { categorySlug: r.catSlug, sellerName: r.sellerName })),
      total: Number(count),
      page,
      pageSize,
      categorySlug,
      facets,
    };
  } catch {
    return {
      items: [],
      total: 0,
      page,
      pageSize,
      categorySlug,
      facets: emptyFacets(),
    };
  }
}

function emptyFacets() {
  return { colors: {} as Record<string, number>, styles: {} as Record<string, number>, minPrice: Infinity, maxPrice: 0 };
}

export async function getProductBySlug(slug: string) {
  const rows = await db
    .select({ p: schema.products, catSlug: schema.categories.slug, catName: schema.categories.name, sellerName: schema.sellers.businessName })
    .from(schema.products)
    .innerJoin(schema.categories, eq(schema.categories.id, schema.products.categoryId))
    .innerJoin(schema.sellers, eq(schema.sellers.id, schema.products.sellerId))
    .where(eq(schema.products.slug, slug))
    .limit(1);
  if (!rows[0]) return null;
  return { ...toDTO(rows[0].p, { categorySlug: rows[0].catSlug, sellerName: rows[0].sellerName }), categoryName: rows[0].catName };
}

/** All approved products in the small "lite" form the editors and auto-designer need. */
export async function catalogueLite(): Promise<ProductLite[]> {
  const r = await searchProducts({ pageSize: 100, page: 1 });
  const all = [...r.items];
  for (let page = 2; (page - 1) * 100 < r.total; page++) {
    const more = await searchProducts({ pageSize: 100, page });
    all.push(...more.items);
  }
  return all.map(toLite);
}

export async function productsByIds(ids: string[]) {
  if (!ids.length) return [];
  const r = await searchProducts({ ids, pageSize: 100, includeAllStatuses: true });
  return r.items;
}
