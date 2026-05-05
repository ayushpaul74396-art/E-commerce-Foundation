import { Router, type IRouter } from "express";
import { eq, desc, ilike, or, sql } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import OpenAI from "openai";
import { db, chatSessionsTable, chatMessagesTable, productsTable, categoriesTable } from "@workspace/db";
import { SendChatMessageBody } from "@workspace/api-zod";

const router: IRouter = Router();

if (!process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || !process.env.AI_INTEGRATIONS_OPENAI_API_KEY) {
  throw new Error("OpenAI AI integration env vars not set. Did you provision the integration?");
}

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

async function searchProducts(query: string, limit = 5) {
  const terms = query.toLowerCase().split(" ").filter((w) => w.length > 2);
  if (!terms.length) return [];

  const products = await db
    .select()
    .from(productsTable)
    .where(
      or(
        ilike(productsTable.title, `%${query}%`),
        ilike(productsTable.brand, `%${query}%`),
        ilike(productsTable.description, `%${query}%`),
      ),
    )
    .limit(limit);

  const categories = await db.select().from(categoriesTable);
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  return products.map((p) => ({
    id: p.id,
    title: p.title,
    brand: p.brand,
    basePrice: p.basePrice,
    discountPercent: p.discountPercent,
    finalPrice: Math.round(p.basePrice * (1 - p.discountPercent / 100)),
    images: p.images,
    categoryName: categoryById.get(p.categoryId)?.name ?? "",
    averageRating: 0,
    reviewCount: 0,
    totalStock: 0,
  }));
}

function buildSystemPrompt(products: any[]): string {
  const productContext =
    products.length > 0
      ? `\n\nRelevant products in our catalog:\n${products
          .map(
            (p) =>
              `- ${p.brand} ${p.title}: ₹${p.finalPrice} (${p.discountPercent}% off from ₹${p.basePrice}) | Category: ${p.categoryName} | ID: ${p.id}`,
          )
          .join("\n")}`
      : "";

  return `You are StepStyle Assistant, a helpful AI shopping assistant for StepStyle — India's premium online shoe store. You help customers find the perfect footwear, answer questions about products, returns, delivery, and sizing.

Your personality: Friendly, knowledgeable, and enthusiastic about shoes. You speak in a warm, helpful tone.

Key information:
- Free delivery on orders above ₹499
- 7-day easy returns
- Sizes available: UK 5 to UK 12
- Delivery: 3-7 business days across India
- Payment: UPI, Cards, Net Banking, Wallets, Cash on Delivery
- Return policy: Unworn shoes in original packaging, within 7 days${productContext}

When recommending products, mention their IDs so the frontend can display them as cards. Format product IDs like: [PRODUCT:123].

Keep responses concise and helpful. If asked about something outside shoes or StepStyle, politely redirect.`;
}

router.post("/chat/message", async (req, res): Promise<void> => {
  const parsed = SendChatMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { message, sessionId } = parsed.data;
  const auth = getAuth(req);
  const userId = auth?.userId ?? null;

  // Ensure session exists
  const existingSession = await db
    .select()
    .from(chatSessionsTable)
    .where(eq(chatSessionsTable.id, sessionId))
    .limit(1);

  if (!existingSession[0]) {
    await db.insert(chatSessionsTable).values({ id: sessionId, userId });
  }

  // Store user message
  await db.insert(chatMessagesTable).values({
    sessionId,
    role: "user",
    content: message,
  });

  // Get conversation history
  const history = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.sessionId, sessionId))
    .orderBy(chatMessagesTable.createdAt)
    .limit(20);

  // RAG: search for relevant products based on user message
  const relevantProducts = await searchProducts(message);

  const systemPrompt = buildSystemPrompt(relevantProducts);

  // Stream SSE response
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    ...history.slice(0, -1).map((h) => ({
      role: h.role as "user" | "assistant",
      content: h.content,
    })),
    { role: "user", content: message },
  ];

  let fullContent = "";

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages,
      stream: true,
      temperature: 0.7,
      max_tokens: 500,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content ?? "";
      if (delta) {
        fullContent += delta;
        res.write(`data: ${JSON.stringify({ type: "delta", content: delta })}\n\n`);
      }
    }

    // Parse product IDs mentioned in the response
    const productIdMatches = fullContent.match(/\[PRODUCT:(\d+)\]/g) ?? [];
    const mentionedProductIds = productIdMatches.map((m) => parseInt(m.replace("[PRODUCT:", "").replace("]", ""), 10));

    const mentionedProducts = relevantProducts.filter((p) => mentionedProductIds.includes(p.id));

    // Store assistant message
    await db.insert(chatMessagesTable).values({
      sessionId,
      role: "assistant",
      content: fullContent,
    });

    // Clean content (remove [PRODUCT:N] markers)
    const cleanContent = fullContent.replace(/\[PRODUCT:\d+\]/g, "").trim();

    res.write(
      `data: ${JSON.stringify({
        type: "done",
        content: cleanContent,
        products: mentionedProducts,
      })}\n\n`,
    );
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Failed to get AI response";
    res.write(`data: ${JSON.stringify({ type: "error", error: errMsg })}\n\n`);
  } finally {
    res.end();
  }
});

router.get("/chat/history", async (req, res): Promise<void> => {
  const sessionId = req.query.sessionId as string;
  if (!sessionId) {
    res.json([]);
    return;
  }

  const messages = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.sessionId, sessionId))
    .orderBy(chatMessagesTable.createdAt)
    .limit(50);

  res.json(messages);
});

export default router;
