import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import { db, reviewsTable } from "@workspace/db";
import { CreateProductReviewBody, CreateProductReviewParams, ListProductReviewsParams, ListProductReviewsQueryParams } from "@workspace/api-zod";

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

router.get("/products/:id/reviews", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = ListProductReviewsParams.safeParse({ id: parseInt(rawId, 10) });
  const queryParams = ListProductReviewsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: "Invalid product ID" });
    return;
  }

  const page = queryParams.data?.page ?? 1;
  const limit = queryParams.data?.limit ?? 10;
  const offset = (page - 1) * limit;

  const [reviews, [{ total }], [ratingData]] = await Promise.all([
    db
      .select()
      .from(reviewsTable)
      .where(eq(reviewsTable.productId, params.data.id))
      .orderBy(desc(reviewsTable.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: sql<number>`COUNT(*)` })
      .from(reviewsTable)
      .where(eq(reviewsTable.productId, params.data.id)),
    db
      .select({
        avg: sql<number>`COALESCE(AVG(${reviewsTable.rating}), 0)`,
        five: sql<number>`COUNT(*) FILTER (WHERE ${reviewsTable.rating} = 5)`,
        four: sql<number>`COUNT(*) FILTER (WHERE ${reviewsTable.rating} = 4)`,
        three: sql<number>`COUNT(*) FILTER (WHERE ${reviewsTable.rating} = 3)`,
        two: sql<number>`COUNT(*) FILTER (WHERE ${reviewsTable.rating} = 2)`,
        one: sql<number>`COUNT(*) FILTER (WHERE ${reviewsTable.rating} = 1)`,
      })
      .from(reviewsTable)
      .where(eq(reviewsTable.productId, params.data.id)),
  ]);

  res.json({
    reviews,
    total: Number(total),
    page,
    averageRating: Math.round(Number(ratingData?.avg ?? 0) * 10) / 10,
    ratingBreakdown: {
      five: Number(ratingData?.five ?? 0),
      four: Number(ratingData?.four ?? 0),
      three: Number(ratingData?.three ?? 0),
      two: Number(ratingData?.two ?? 0),
      one: Number(ratingData?.one ?? 0),
    },
  });
});

router.post("/products/:id/reviews", requireAuth, async (req: any, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = CreateProductReviewParams.safeParse({ id: parseInt(rawId, 10) });
  const parsed = CreateProductReviewBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const [review] = await db
    .insert(reviewsTable)
    .values({
      productId: params.data.id,
      userId: req.userId,
      userName: "User",
      rating: parsed.data.rating,
      title: parsed.data.title,
      content: parsed.data.content,
      images: parsed.data.images ?? [],
    })
    .returning();

  res.status(201).json(review);
});

export default router;
