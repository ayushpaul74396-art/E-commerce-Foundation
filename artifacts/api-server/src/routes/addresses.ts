import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import { db, addressesTable } from "@workspace/db";
import { CreateAddressBody, UpdateAddressParams, UpdateAddressBody, DeleteAddressParams } from "@workspace/api-zod";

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

router.get("/addresses", requireAuth, async (req: any, res): Promise<void> => {
  const addresses = await db
    .select()
    .from(addressesTable)
    .where(eq(addressesTable.userId, req.userId));
  res.json(addresses);
});

router.post("/addresses", requireAuth, async (req: any, res): Promise<void> => {
  const parsed = CreateAddressBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [address] = await db
    .insert(addressesTable)
    .values({ ...parsed.data, userId: req.userId })
    .returning();

  res.status(201).json(address);
});

router.patch("/addresses/:id", requireAuth, async (req: any, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateAddressParams.safeParse({ id: parseInt(rawId, 10) });
  const parsed = UpdateAddressBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const [address] = await db
    .update(addressesTable)
    .set({ ...parsed.data, userId: req.userId })
    .where(and(eq(addressesTable.id, params.data.id), eq(addressesTable.userId, req.userId)))
    .returning();

  if (!address) {
    res.status(404).json({ error: "Address not found" });
    return;
  }

  res.json(address);
});

router.delete("/addresses/:id", requireAuth, async (req: any, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteAddressParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid address ID" });
    return;
  }

  await db
    .delete(addressesTable)
    .where(and(eq(addressesTable.id, params.data.id), eq(addressesTable.userId, req.userId)));

  res.sendStatus(204);
});

export default router;
