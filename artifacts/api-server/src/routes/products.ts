import { Router, type IRouter } from "express";
import { eq, desc, sql, and, gte, lte, ilike, inArray } from "drizzle-orm";
import { db, productsTable, productVariantsTable, categoriesTable, sellersTable, reviewsTable } from "@workspace/db";
import {
  ListProductsQueryParams,
  GetProductParams,
  GetSimilarProductsParams,
  GetSimilarProductsQueryParams,
  GetTrendingProductsQueryParams,
  GetDealProductsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function computeFinalPrice(basePrice: number, discountPercent: number): number {
  return Math.round(basePrice * (1 - discountPercent / 100));
}

async function enrichProducts(products: typeof productsTable.$inferSelect[]) {
  if (!products.length) return [];

  const ids = products.map((p) => p.id);

  const [variants, reviews, categories] = await Promise.all([
    db.select().from(productVariantsTable).where(inArray(productVariantsTable.productId, ids)),
    db
      .select({
        productId: reviewsTable.productId,
        avgRating: sql<number>`COALESCE(AVG(${reviewsTable.rating}), 0)`,
        count: sql<number>`COUNT(*)`,
      })
      .from(reviewsTable)
      .where(inArray(reviewsTable.productId, ids))
      .groupBy(reviewsTable.productId),
    db.select().from(categoriesTable),
  ]);

  const variantsByProduct = new Map<number, typeof productVariantsTable.$inferSelect[]>();
  for (const v of variants) {
    if (!variantsByProduct.has(v.productId)) variantsByProduct.set(v.productId, []);
    variantsByProduct.get(v.productId)!.push(v);
  }

  const reviewsByProduct = new Map<number, { avgRating: number; count: number }>();
  for (const r of reviews) {
    reviewsByProduct.set(r.productId, { avgRating: r.avgRating, count: Number(r.count) });
  }

  const categoryById = new Map(categories.map((c) => [c.id, c]));

  return products.map((p) => {
    const pvs = variantsByProduct.get(p.id) ?? [];
    const totalStock = pvs.reduce((acc, v) => acc + v.stock, 0);
    const ratingData = reviewsByProduct.get(p.id) ?? { avgRating: 0, count: 0 };
    const category = categoryById.get(p.categoryId);
    return {
      ...p,
      finalPrice: computeFinalPrice(p.basePrice, p.discountPercent),
      totalStock,
      averageRating: Math.round(ratingData.avgRating * 10) / 10,
      reviewCount: ratingData.count,
      categoryName: category?.name ?? "",
    };
  });
}

router.get("/products", async (req, res): Promise<void> => {
  const params = ListProductsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const {
    category,
    brand,
    minPrice,
    maxPrice,
    search,
    sortBy,
    page = 1,
    limit = 24,
  } = params.data;

  const conditions: ReturnType<typeof eq>[] = [];

  if (category) {
    const cat = await db
      .select()
      .from(categoriesTable)
      .where(eq(categoriesTable.slug, category))
      .limit(1);
    if (cat[0]) {
      conditions.push(eq(productsTable.categoryId, cat[0].id) as any);
    }
  }
  if (brand) {
    conditions.push(ilike(productsTable.brand, `%${brand}%`) as any);
  }
  if (minPrice != null) {
    conditions.push(gte(productsTable.basePrice, minPrice) as any);
  }
  if (maxPrice != null) {
    conditions.push(lte(productsTable.basePrice, maxPrice) as any);
  }
  if (search) {
    conditions.push(
      sql`(${ilike(productsTable.title, `%${search}%`)} OR ${ilike(productsTable.brand, `%${search}%`)})` as any,
    );
  }

  const offset = (page - 1) * limit;
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  let orderBy: any = desc(productsTable.createdAt);
  if (sortBy === "price_asc") orderBy = productsTable.basePrice;
  if (sortBy === "price_desc") orderBy = desc(productsTable.basePrice);
  if (sortBy === "discount") orderBy = desc(productsTable.discountPercent);

  const [products, [{ total }]] = await Promise.all([
    db
      .select()
      .from(productsTable)
      .where(whereClause)
      .orderBy(orderBy)
      .limit(limit)
      .offset(offset),
    db
      .select({ total: sql<number>`COUNT(*)` })
      .from(productsTable)
      .where(whereClause),
  ]);

  const enriched = await enrichProducts(products);

  res.json({
    products: enriched,
    total: Number(total),
    page,
    totalPages: Math.ceil(Number(total) / limit),
  });
});

router.get("/products/trending", async (req, res): Promise<void> => {
  const params = GetTrendingProductsQueryParams.safeParse(req.query);
  const limit = params.data?.limit ?? 12;
  const products = await db
    .select()
    .from(productsTable)
    .orderBy(desc(productsTable.createdAt))
    .limit(limit);
  const enriched = await enrichProducts(products);
  res.json(enriched);
});

router.get("/products/deals", async (req, res): Promise<void> => {
  const params = GetDealProductsQueryParams.safeParse(req.query);
  const limit = params.data?.limit ?? 12;
  const products = await db
    .select()
    .from(productsTable)
    .where(gte(productsTable.discountPercent, 20))
    .orderBy(desc(productsTable.discountPercent))
    .limit(limit);
  const enriched = await enrichProducts(products);
  res.json(enriched);
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetProductParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, params.data.id));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const [variants, reviews, category, seller] = await Promise.all([
    db
      .select()
      .from(productVariantsTable)
      .where(eq(productVariantsTable.productId, product.id)),
    db
      .select()
      .from(reviewsTable)
      .where(eq(reviewsTable.productId, product.id)),
    product.categoryId
      ? db.select().from(categoriesTable).where(eq(categoriesTable.id, product.categoryId)).limit(1)
      : Promise.resolve([]),
    product.sellerId
      ? db.select().from(sellersTable).where(eq(sellersTable.id, product.sellerId)).limit(1)
      : Promise.resolve([]),
  ]);

  const totalStock = variants.reduce((acc, v) => acc + v.stock, 0);
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
      : 0;

  const ratingBreakdown = { five: 0, four: 0, three: 0, two: 0, one: 0 };
  for (const r of reviews) {
    if (r.rating === 5) ratingBreakdown.five++;
    else if (r.rating === 4) ratingBreakdown.four++;
    else if (r.rating === 3) ratingBreakdown.three++;
    else if (r.rating === 2) ratingBreakdown.two++;
    else if (r.rating === 1) ratingBreakdown.one++;
  }

  res.json({
    ...product,
    finalPrice: computeFinalPrice(product.basePrice, product.discountPercent),
    totalStock,
    averageRating: Math.round(avgRating * 10) / 10,
    reviewCount: reviews.length,
    categoryName: category[0]?.name ?? "",
    sellerName: seller[0]?.name ?? "StepStyle Retail",
    sellerRating: seller[0]?.rating ?? 4.5,
    ratingBreakdown,
    variants,
  });
});

router.get("/products/:id/similar", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetSimilarProductsParams.safeParse({ id: parseInt(rawId, 10) });
  const queryParams = GetSimilarProductsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, params.data.id));

  if (!product) {
    res.json([]);
    return;
  }

  const limit = queryParams.data?.limit ?? 8;
  const similar = await db
    .select()
    .from(productsTable)
    .where(
      and(
        eq(productsTable.categoryId, product.categoryId),
        sql`${productsTable.id} != ${product.id}`,
      ),
    )
    .limit(limit);

  const enriched = await enrichProducts(similar);
  res.json(enriched);
});

export default router;
