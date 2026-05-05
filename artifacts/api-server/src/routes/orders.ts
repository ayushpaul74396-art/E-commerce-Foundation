import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import {
  db,
  ordersTable,
  orderItemsTable,
  cartItemsTable,
  productsTable,
  addressesTable,
} from "@workspace/db";
import { CreateOrderBody, GetOrderParams } from "@workspace/api-zod";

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

function getTimeline(status: string, createdAt: Date) {
  const statuses = ["PENDING", "PACKED", "SHIPPED", "DELIVERED"];
  const labels = ["Order Placed", "Packed", "Shipped", "Delivered"];
  const currentIdx = statuses.indexOf(status);
  return statuses.map((s, i) => ({
    status: s,
    label: labels[i],
    completed: i <= currentIdx,
    date: i <= currentIdx ? new Date(createdAt.getTime() + i * 24 * 60 * 60 * 1000).toLocaleDateString("en-IN") : null,
  }));
}

router.get("/orders", requireAuth, async (req: any, res): Promise<void> => {
  const orders = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.userId, req.userId))
    .orderBy(desc(ordersTable.createdAt));

  const enriched = await Promise.all(
    orders.map(async (order) => {
      const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, order.id));
      return {
        ...order,
        itemCount: items.reduce((acc, i) => acc + i.quantity, 0),
      };
    }),
  );

  res.json(enriched);
});

router.post("/orders", requireAuth, async (req: any, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const cartItems = await db
    .select()
    .from(cartItemsTable)
    .where(eq(cartItemsTable.userId, req.userId));

  if (!cartItems.length) {
    res.status(400).json({ error: "Cart is empty" });
    return;
  }

  const products = await db.select().from(productsTable);
  const productById = new Map(products.map((p) => [p.id, p]));

  let subtotal = 0;
  const orderItemsData = cartItems.map((item) => {
    const product = productById.get(item.productId)!;
    const price = Math.round(product.basePrice * (1 - product.discountPercent / 100));
    subtotal += price * item.quantity;
    return {
      productId: item.productId,
      productTitle: product.title,
      productBrand: product.brand,
      productImage: product.images?.[0] ?? "",
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      price,
    };
  });

  const deliveryFee = subtotal > 499 ? 0 : 40;
  const total = subtotal + deliveryFee;
  const estimatedDelivery = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
  });

  const [order] = await db
    .insert(ordersTable)
    .values({
      userId: req.userId,
      status: "PENDING",
      subtotal,
      discount: 0,
      deliveryFee,
      total,
      paymentMethod: parsed.data.paymentMethod,
      paymentId: parsed.data.paymentId ?? null,
      addressId: parsed.data.addressId,
      estimatedDelivery,
    })
    .returning();

  await db.insert(orderItemsTable).values(
    orderItemsData.map((item) => ({ ...item, orderId: order.id })),
  );

  await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, req.userId));

  const [address] = await db
    .select()
    .from(addressesTable)
    .where(eq(addressesTable.id, parsed.data.addressId));

  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, order.id));

  res.status(201).json({
    ...order,
    items,
    address: address ?? null,
    timeline: getTimeline(order.status, order.createdAt),
  });
});

router.get("/orders/:id", requireAuth, async (req: any, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetOrderParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid order ID" });
    return;
  }

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(
      and(
        eq(ordersTable.id, params.data.id),
        eq(ordersTable.userId, req.userId),
      ),
    );

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const [items, address] = await Promise.all([
    db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, order.id)),
    order.addressId
      ? db.select().from(addressesTable).where(eq(addressesTable.id, order.addressId)).limit(1)
      : Promise.resolve([null]),
  ]);

  res.json({
    ...order,
    items,
    address: address[0] ?? null,
    timeline: getTimeline(order.status, order.createdAt),
  });
});

export default router;
