import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db, categoriesTable, productsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/categories", async (_req, res): Promise<void> => {
  const categories = await db
    .select({
      id: categoriesTable.id,
      name: categoriesTable.name,
      slug: categoriesTable.slug,
      productCount: sql<number>`COUNT(${productsTable.id})`,
    })
    .from(categoriesTable)
    .leftJoin(productsTable, sql`${productsTable.categoryId} = ${categoriesTable.id}`)
    .groupBy(categoriesTable.id, categoriesTable.name, categoriesTable.slug);

  res.json(categories.map((c) => ({ ...c, productCount: Number(c.productCount) })));
});

export default router;
