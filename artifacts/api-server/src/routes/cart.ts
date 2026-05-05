import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import { db, cartItemsTable, productsTable, productVariantsTable, categoriesTable } from "@workspace/db";
import { AddToCartBody, UpdateCartItemBody, UpdateCartItemParams, RemoveCartItemParams } from "@workspace/api-zod";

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

async function buildCart(userId: string) {
  const items = await db
    .select()
    .from(cartItemsTable)
    .where(eq(cartItemsTable.userId, userId));

  if (!items.length) {
    return { items: [], subtotal: 0, discount: 0, deliveryFee: 0, total: 0, itemCount: 0 };
  }

  const productIds = [...new Set(items.map((i) => i.productId))];
  const products = await db
    .select()
    .from(productsTable)
    .where(
      productIds.length === 1
        ? eq(productsTable.id, productIds[0])
        : (productsTable.id as any).in(productIds),
    );

  const categories = await db.select().from(categoriesTable);
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const productById = new Map(products.map((p) => [p.id, p]));

  let subtotal = 0;
  let originalTotal = 0;

  const enrichedItems = items.map((item) => {
    const product = productById.get(item.productId);
    if (!product) return null;
    const finalPrice = Math.round(product.basePrice * (1 - product.discountPercent / 100));
    subtotal += finalPrice * item.quantity;
    originalTotal += product.basePrice * item.quantity;
    return {
      ...item,
      product: {
        ...product,
        finalPrice,
        totalStock: 0,
        averageRating: 0,
        reviewCount: 0,
        categoryName: categoryById.get(product.categoryId)?.name ?? "",
      },
    };
  }).filter(Boolean);

  const discount = Math.round(originalTotal - subtotal);
  const deliveryFee = subtotal > 499 ? 0 : 40;
  const total = subtotal + deliveryFee;

  return {
    items: enrichedItems,
    subtotal,
    discount,
    deliveryFee,
    total,
    itemCount: items.reduce((acc, i) => acc + i.quantity, 0),
  };
}

router.get("/cart", requireAuth, async (req: any, res): Promise<void> => {
  const cart = await buildCart(req.userId);
  res.json(cart);
});

router.post("/cart/items", requireAuth, async (req: any, res): Promise<void> => {
  const parsed = AddToCartBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { productId, variantId, quantity, size, color } = parsed.data;

  // Check if item already in cart
  const existing = await db
    .select()
    .from(cartItemsTable)
    .where(
      and(
        eq(cartItemsTable.userId, req.userId),
        eq(cartItemsTable.productId, productId),
      ),
    )
    .limit(1);

  if (existing[0]) {
    await db
      .update(cartItemsTable)
      .set({ quantity: existing[0].quantity + quantity })
      .where(eq(cartItemsTable.id, existing[0].id));
  } else {
    await db.insert(cartItemsTable).values({
      userId: req.userId,
      productId,
      variantId: variantId ?? null,
      quantity,
      size: size ?? null,
      color: color ?? null,
    });
  }

  const cart = await buildCart(req.userId);
  res.status(201).json(cart);
});

router.patch("/cart/items/:itemId", requireAuth, async (req: any, res): Promise<void> => {
  const rawId = Array.isArray(req.params.itemId) ? req.params.itemId[0] : req.params.itemId;
  const params = UpdateCartItemParams.safeParse({ itemId: parseInt(rawId, 10) });
  const parsed = UpdateCartItemBody.safeParse(req.body);

  if (!params.success || !parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  if (parsed.data.quantity <= 0) {
    await db
      .delete(cartItemsTable)
      .where(
        and(
          eq(cartItemsTable.id, params.data.itemId),
          eq(cartItemsTable.userId, req.userId),
        ),
      );
  } else {
    await db
      .update(cartItemsTable)
      .set({ quantity: parsed.data.quantity })
      .where(
        and(
          eq(cartItemsTable.id, params.data.itemId),
          eq(cartItemsTable.userId, req.userId),
        ),
      );
  }

  const cart = await buildCart(req.userId);
  res.json(cart);
});

router.delete("/cart/items/:itemId", requireAuth, async (req: any, res): Promise<void> => {
  const rawId = Array.isArray(req.params.itemId) ? req.params.itemId[0] : req.params.itemId;
  const params = RemoveCartItemParams.safeParse({ itemId: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid item ID" });
    return;
  }

  await db
    .delete(cartItemsTable)
    .where(
      and(
        eq(cartItemsTable.id, params.data.itemId),
        eq(cartItemsTable.userId, req.userId),
      ),
    );

  const cart = await buildCart(req.userId);
  res.json(cart);
});

router.delete("/cart/clear", requireAuth, async (req: any, res): Promise<void> => {
  await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, req.userId));
  const cart = await buildCart(req.userId);
  res.json(cart);
});

export default router;
