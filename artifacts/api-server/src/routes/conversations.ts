import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import {
  db,
  chatSessionsTable,
  chatMessagesTable,
} from "@workspace/db";
import {
  CreateOpenaiConversationBody,
  GetOpenaiConversationParams,
  DeleteOpenaiConversationParams,
  ListOpenaiMessagesParams,
  SendOpenaiMessageParams,
  SendOpenaiMessageBody,
} from "@workspace/api-zod";
import OpenAI from "openai";

const router: IRouter = Router();

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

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

router.get("/conversations", requireAuth, async (req: any, res): Promise<void> => {
  const sessions = await db
    .select()
    .from(chatSessionsTable)
    .where(eq(chatSessionsTable.userId, req.userId))
    .orderBy(desc(chatSessionsTable.updatedAt));

  const enriched = await Promise.all(
    sessions.map(async (s) => {
      const [lastMsg] = await db
        .select()
        .from(chatMessagesTable)
        .where(eq(chatMessagesTable.sessionId, s.id))
        .orderBy(desc(chatMessagesTable.createdAt))
        .limit(1);
      return {
        id: s.id,
        title: lastMsg?.content?.slice(0, 50) ?? "New Conversation",
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      };
    }),
  );

  res.json(enriched);
});

router.post("/conversations", requireAuth, async (req: any, res): Promise<void> => {
  const parsed = CreateOpenaiConversationBody.safeParse(req.body);
  const id = `conv_${req.userId}_${Date.now()}`;

  await db.insert(chatSessionsTable).values({
    id,
    userId: req.userId,
  });

  res.status(201).json({ id, title: parsed.data?.title ?? "New Conversation", createdAt: new Date(), updatedAt: new Date() });
});

router.get("/conversations/:id", requireAuth, async (req: any, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetOpenaiConversationParams.safeParse({ id: parseInt(rawId, 10) });

  const session = await db
    .select()
    .from(chatSessionsTable)
    .where(eq(chatSessionsTable.id, rawId))
    .limit(1);

  if (!session[0] || session[0].userId !== req.userId) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const messages = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.sessionId, rawId))
    .orderBy(chatMessagesTable.createdAt);

  res.json({
    id: rawId,
    title: messages[0]?.content?.slice(0, 50) ?? "Conversation",
    createdAt: session[0].createdAt,
    updatedAt: session[0].updatedAt,
    messages,
  });
});

router.delete("/conversations/:id", requireAuth, async (req: any, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

  const session = await db
    .select()
    .from(chatSessionsTable)
    .where(eq(chatSessionsTable.id, rawId))
    .limit(1);

  if (!session[0] || session[0].userId !== req.userId) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  await db.delete(chatSessionsTable).where(eq(chatSessionsTable.id, rawId));
  res.sendStatus(204);
});

router.get("/conversations/:id/messages", requireAuth, async (req: any, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

  const messages = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.sessionId, rawId))
    .orderBy(chatMessagesTable.createdAt);

  res.json(messages);
});

router.post("/conversations/:id/messages", requireAuth, async (req: any, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = SendOpenaiMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { message } = parsed.data;

  await db.insert(chatMessagesTable).values({
    sessionId: rawId,
    role: "user",
    content: message,
  });

  const history = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.sessionId, rawId))
    .orderBy(chatMessagesTable.createdAt)
    .limit(20);

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  let fullContent = "";

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are StepStyle Assistant, a helpful AI shopping assistant for StepStyle — India's premium online shoe store. Be friendly, concise, and helpful.",
        },
        ...history.slice(0, -1).map((h) => ({
          role: h.role as "user" | "assistant",
          content: h.content,
        })),
        { role: "user", content: message },
      ],
      stream: true,
      max_tokens: 500,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content ?? "";
      if (delta) {
        fullContent += delta;
        res.write(`data: ${JSON.stringify({ type: "delta", content: delta })}\n\n`);
      }
    }

    await db.insert(chatMessagesTable).values({
      sessionId: rawId,
      role: "assistant",
      content: fullContent,
    });

    res.write(`data: ${JSON.stringify({ type: "done", content: fullContent })}\n\n`);
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "AI error";
    res.write(`data: ${JSON.stringify({ type: "error", error: errMsg })}\n\n`);
  } finally {
    res.end();
  }
});

export default router;
