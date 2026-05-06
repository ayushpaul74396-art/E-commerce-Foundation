import { Router, type IRouter } from "express";
import { eq, desc, gte, sql, and, ilike } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import {
  db,
  usersTable,
  productsTable,
  productVariantsTable,
  ordersTable,
  orderItemsTable,
  categoriesTable,
} from "@workspace/db";
import {
  AdminListProductsQueryParams,
  AdminCreateProductBody,
  AdminUpdateProductParams,
  AdminUpdateProductBody,
  AdminDeleteProductParams,
  AdminListOrdersQueryParams,
  AdminUpdateOrderStatusParams,
  AdminUpdateOrderStatusBody,
  AdminListUsersQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const requireAdmin = async (req: any, res: any, next: any) => {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  // Upsert user and check role
  let user = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1)
    .then((r) => r[0]);

  if (!user) {
    // Create user on first admin access attempt
    [user] = await db
      .insert(usersTable)
      .values({ id: userId, email: "", name: "", role: "USER" })
      .onConflictDoNothing()
      .returning();
  }

  if (!user || user.role !== "ADMIN") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }

  req.userId = userId;
  next();
};

// Bootstrap: promote current user to ADMIN if no admins exist yet
router.post("/admin/bootstrap", async (req: any, res): Promise<void> => {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const existingAdmins = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.role, "ADMIN"))
    .limit(1);

  if (existingAdmins.length > 0) {
    res.status(403).json({ error: "An admin already exists. Contact them for access." });
    return;
  }

  const [user] = await db
    .insert(usersTable)
    .values({ id: userId, email: "", name: "", role: "ADMIN" })
    .onConflictDoUpdate({ target: usersTable.id, set: { role: "ADMIN" } })
    .returning();

  res.json({ success: true, user });
});

// Admin stats
router.get("/admin/stats", requireAdmin, async (_req, res): Promise<void> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const [
    [{ totalOrders }],
    [{ todayRevenue }],
    [{ newCustomers }],
    [{ lowStockCount }],
    salesByDay,
  ] = await Promise.all([
    db.select({ totalOrders: sql<number>`COUNT(*)` }).from(ordersTable),
    db
      .select({ todayRevenue: sql<number>`COALESCE(SUM(${ordersTable.total}), 0)` })
      .from(ordersTable)
      .where(gte(ordersTable.createdAt, today)),
    db
      .select({ newCustomers: sql<number>`COUNT(*)` })
      .from(usersTable)
      .where(gte(usersTable.createdAt, weekAgo)),
    db
      .select({ lowStockCount: sql<number>`COUNT(DISTINCT ${productVariantsTable.productId})` })
      .from(productVariantsTable)
      .where(sql`${productVariantsTable.stock} < 5 AND ${productVariantsTable.stock} >= 0`),
    db
      .select({
        day: sql<string>`DATE(${ordersTable.createdAt})`,
        revenue: sql<number>`COALESCE(SUM(${ordersTable.total}), 0)`,
        orders: sql<number>`COUNT(*)`,
      })
      .from(ordersTable)
      .where(gte(ordersTable.createdAt, weekAgo))
      .groupBy(sql`DATE(${ordersTable.createdAt})`)
      .orderBy(sql`DATE(${ordersTable.createdAt})`),
  ]);

  res.json({
    totalOrders: Number(totalOrders),
    todayRevenue: Number(todayRevenue),
    newCustomersThisWeek: Number(newCustomers),
    lowStockCount: Number(lowStockCount),
    salesByDay: salesByDay.map((s) => ({
      day: s.day,
      revenue: Number(s.revenue),
      orders: Number(s.orders),
    })),
  });
});

// Admin products
router.get("/admin/products", requireAdmin, async (req, res): Promise<void> => {
  const params = AdminListProductsQueryParams.safeParse(req.query);
  const page = params.data?.page ?? 1;
  const limit = params.data?.limit ?? 20;
  const search = params.data?.search;
  const offset = (page - 1) * limit;

  const where = search
    ? sql`(${ilike(productsTable.title, `%${search}%`)} OR ${ilike(productsTable.brand, `%${search}%`)})`
    : undefined;

  const [products, [{ total }]] = await Promise.all([
    db.select().from(productsTable).where(where as any).limit(limit).offset(offset).orderBy(desc(productsTable.createdAt)),
    db.select({ total: sql<number>`COUNT(*)` }).from(productsTable).where(where as any),
  ]);

  const categories = await db.select().from(categoriesTable);
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const enriched = products.map((p) => ({
    ...p,
    finalPrice: Math.round(p.basePrice * (1 - p.discountPercent / 100)),
    totalStock: 0,
    averageRating: 0,
    reviewCount: 0,
    categoryName: categoryById.get(p.categoryId)?.name ?? "",
  }));

  res.json({ products: enriched, total: Number(total), page, totalPages: Math.ceil(Number(total) / limit) });
});

router.post("/admin/products", requireAdmin, async (req, res): Promise<void> => {
  const parsed = AdminCreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { variants, ...productData } = parsed.data as any;

  const [product] = await db.insert(productsTable).values(productData).returning();

  if (variants?.length) {
    await db.insert(productVariantsTable).values(
      variants.map((v: any) => ({ ...v, productId: product.id })),
    );
  }

  res.status(201).json(product);
});

router.put("/admin/products/:id", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = AdminUpdateProductParams.safeParse({ id: parseInt(rawId, 10) });
  const parsed = AdminUpdateProductBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const { variants, ...productData } = parsed.data as any;

  const [product] = await db
    .update(productsTable)
    .set(productData)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json({ ...product, finalPrice: Math.round(product.basePrice * (1 - product.discountPercent / 100)), totalStock: 0, averageRating: 0, reviewCount: 0, categoryName: "" });
});

router.delete("/admin/products/:id", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = AdminDeleteProductParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  await db.delete(productsTable).where(eq(productsTable.id, params.data.id));
  res.sendStatus(204);
});

// Admin orders
router.get("/admin/orders", requireAdmin, async (req, res): Promise<void> => {
  const params = AdminListOrdersQueryParams.safeParse(req.query);
  const page = params.data?.page ?? 1;
  const limit = params.data?.limit ?? 20;
  const status = params.data?.status;
  const offset = (page - 1) * limit;

  const where = status ? eq(ordersTable.status, status) : undefined;

  const [orders, [{ total }]] = await Promise.all([
    db.select().from(ordersTable).where(where).limit(limit).offset(offset).orderBy(desc(ordersTable.createdAt)),
    db.select({ total: sql<number>`COUNT(*)` }).from(ordersTable).where(where),
  ]);

  const enriched = await Promise.all(
    orders.map(async (order) => {
      const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, order.id));
      return { ...order, items, itemCount: items.reduce((a, i) => a + i.quantity, 0) };
    }),
  );

  res.json({ orders: enriched, total: Number(total), page, totalPages: Math.ceil(Number(total) / limit) });
});

router.patch("/admin/orders/:id/status", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = AdminUpdateOrderStatusParams.safeParse({ id: parseInt(rawId, 10) });
  const parsed = AdminUpdateOrderStatusBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const [order] = await db
    .update(ordersTable)
    .set({ status: parsed.data.status })
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(order);
});

// Admin users
router.get("/admin/users", requireAdmin, async (req, res): Promise<void> => {
  const params = AdminListUsersQueryParams.safeParse(req.query);
  const page = params.data?.page ?? 1;
  const limit = params.data?.limit ?? 20;
  const offset = (page - 1) * limit;

  const [users, [{ total }]] = await Promise.all([
    db.select().from(usersTable).limit(limit).offset(offset).orderBy(desc(usersTable.createdAt)),
    db.select({ total: sql<number>`COUNT(*)` }).from(usersTable),
  ]);

  res.json({ users, total: Number(total), page, totalPages: Math.ceil(Number(total) / limit) });
});

export default router;
