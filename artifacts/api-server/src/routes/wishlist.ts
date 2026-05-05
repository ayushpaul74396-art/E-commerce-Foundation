import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import { db, wishlistItemsTable, productsTable, categoriesTable } from "@workspace/db";
import { AddToWishlistBody, RemoveFromWishlistParams } from "@workspace/api-zod";

const router: IRouter = Router();

const requireAuth = (req: any, res: any, next: any) => {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.userId = userId;
  next();
};

async function buildWishlist(userId: string) {
  const items = await db
    .select()
    .from(wishlistItemsTable)
    .where(eq(wishlistItemsTable.userId, userId));

  if (!items.length) return { items: [], total: 0 };

  const productIds = items.map((i) => i.productId);
  const products = await db.select().from(productsTable);
  const categories = await db.select().from(categoriesTable);

  const productById = new Map(products.map((p) => [p.id, p]));
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const enriched = items.map((item) => {
    const product = productById.get(item.productId);
    if (!product) return null;
    return {
      ...item,
      product: {
        ...product,
        finalPrice: Math.round(product.basePrice * (1 - product.discountPercent / 100)),
        totalStock: 0,
        averageRating: 0,
        reviewCount: 0,
        categoryName: categoryById.get(product.categoryId)?.name ?? "",
      },
    };
  }).filter(Boolean);

  return { items: enriched, total: enriched.length };
}

router.get("/wishlist", requireAuth, async (req: any, res): Promise<void> => {
  const wishlist = await buildWishlist(req.userId);
  res.json(wishlist);
});

router.post("/wishlist/items", requireAuth, async (req: any, res): Promise<void> => {
  const parsed = AddToWishlistBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await db
    .select()
    .from(wishlistItemsTable)
    .where(
      and(
        eq(wishlistItemsTable.userId, req.userId),
        eq(wishlistItemsTable.productId, parsed.data.productId),
      ),
    )
    .limit(1);

  if (!existing[0]) {
    await db.insert(wishlistItemsTable).values({
      userId: req.userId,
      productId: parsed.data.productId,
    });
  }

  const wishlist = await buildWishlist(req.userId);
  res.status(201).json(wishlist);
});

router.delete("/wishlist/items/:productId", requireAuth, async (req: any, res): Promise<void> => {
  const rawId = Array.isArray(req.params.productId) ? req.params.productId[0] : req.params.productId;
  const params = RemoveFromWishlistParams.safeParse({ productId: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  await db
    .delete(wishlistItemsTable)
    .where(
      and(
        eq(wishlistItemsTable.userId, req.userId),
        eq(wishlistItemsTable.productId, params.data.productId),
      ),
    );

  const wishlist = await buildWishlist(req.userId);
  res.json(wishlist);
});

export default router;
