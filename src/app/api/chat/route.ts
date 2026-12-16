import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { z } from "zod";
import { resolveChatBackend, stripOldAttachments, type ChatBackend } from "@/lib/chat/backend";
import { chatModels, defaultChatModel, isChatModel } from "@/lib/chat/models";
import type { ChatMessage } from "@/lib/chat/types";

/**
 * Chat endpoint. On Cloudflare, requests are proxied through the `CHAT_BACKEND`
 * Service Binding to the `chatplt-backend` RAG Worker, which streams the AI SDK
 * UI message stream; a deployment without the binding returns an error unless
 * CHAT_MOCK=1. Off Cloudflare (local dev, e2e) a MOCK pipeline streams the same
 * events. See README › Chat.
 */

const bodySchema = z.object({
  id: z.string().max(100).optional(),
  messages: z.array(z.looseObject({ role: z.string(), parts: z.array(z.unknown()) })).min(1).max(200),
  model: z.string().optional(),
  locale: z.string().optional(),
});

const knowledgeBase = [
  { sourceId: "doc-1", title: "Product handbook", filename: "product-handbook.pdf", mediaType: "application/pdf" },
  { sourceId: "doc-2", title: "API guidelines", filename: "api-guidelines.md", mediaType: "text/markdown" },
  { sourceId: "doc-3", title: "Support FAQ", filename: "support-faq.docx", mediaType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
];

function lastUserText(messages: ChatMessage[]): string {
  const last = [...messages].reverse().find((m) => m.role === "user");
  return (last?.parts ?? [])
    .map((p) => (p.type === "text" ? p.text : ""))
    .join(" ")
    .trim();
}

function attachedFiles(messages: ChatMessage[]): string[] {
  const last = [...messages].reverse().find((m) => m.role === "user");
  return (last?.parts ?? []).flatMap((p) => (p.type === "file" ? [p.filename ?? "file"] : []));
}

function mockAnswer(question: string, files: string[], model: string, ja: boolean): string {
  const label = chatModels.find((m) => m.id === model)?.label ?? model;
  const quoted = question.length > 120 ? `${question.slice(0, 117)}…` : question;
  const fileNote = files.length
    ? ja
      ? `\n\n添付ファイル（${files.join("、")}）を受け取りました。実際のバックエンドでは取り込み（チャンク化・埋め込み）の対象になります。`
      : `\n\nI received your attachment(s): ${files.join(", ")}. A real backend would ingest them (chunk + embed) first.`
    : "";

  if (ja) {
    return `これは **モック応答** です（モデル: ${label}）。バックエンドを接続すると、ここに実際の回答が表示されます。

ご質問: 「${quoted}」

ナレッジベースから関連する 3 件のドキュメントを検索しました [1][2]。RAG パイプラインは次の流れになります。

1. **検索:** 質問を埋め込み、ベクトル DB から上位 *k* 件のチャンクを取得
2. **再ランキング:** 関連度で並べ替え、コンテキストを絞り込む
3. **生成:** 引用付きで回答を生成 [3]

\`\`\`python
# FastAPI 側の最小構成イメージ
@app.post("/api/chat")
async def chat(req: ChatRequest):
    docs = await retriever.search(req.last_user_text, k=5)
    return StreamingResponse(ui_message_stream(docs, req), headers=UI_STREAM_HEADERS)
\`\`\`

| ステップ | 目安レイテンシ |
|---|---|
| 検索 | 50–150 ms |
| 生成（最初のトークン） | 300–800 ms |${fileNote}`;
  }

  return `This is a **mock response** (model: ${label}). Connect a backend and the real answer streams here instead.

You asked: "${quoted}"

I searched the knowledge base and found 3 relevant documents [1][2]. A RAG pipeline usually goes:

1. **Retrieve:** embed the question and pull the top *k* chunks from a vector store
2. **Rerank:** sort by relevance and trim the context
3. **Generate:** answer with citations back to the sources [3]

\`\`\`python
# Minimal FastAPI shape
@app.post("/api/chat")
async def chat(req: ChatRequest):
    docs = await retriever.search(req.last_user_text, k=5)
    return StreamingResponse(ui_message_stream(docs, req), headers=UI_STREAM_HEADERS)
\`\`\`

| Step | Typical latency |
|---|---|
| Retrieval | 50–150 ms |
| Generation (first token) | 300–800 ms |${fileNote}`;
}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(timer), reject(signal.reason)), { once: true });
  });
}

const BACKEND_ERROR_CODES = new Set(["bad_request", "payload_too_large", "rate_limited", "internal_error"]);

/** A one-message stream carrying only an error code, so useChat shows its error state. */
function errorStream(code: string, model: string) {
  return createUIMessageStreamResponse({
    stream: createUIMessageStream<ChatMessage>({
      execute({ writer }) {
        writer.write({ type: "start", messageMetadata: { model, createdAt: Date.now() } });
        writer.write({ type: "error", errorText: code });
      },
    }),
  });
}

async function proxyToBackend(backend: ChatBackend, req: Request, body: z.infer<typeof bodySchema>, model: string) {
  const headers = new Headers({ "content-type": "application/json" });
  const ip = req.headers.get("cf-connecting-ip");
  if (ip) headers.set("x-client-ip", ip);

  let upstream: Response;
  try {
    upstream = await backend.fetch("https://chatplt-backend/chat", {
      method: "POST",
      headers,
      body: JSON.stringify({ ...body, messages: stripOldAttachments(body.messages as unknown as ChatMessage[]) }),
      signal: req.signal,
    });
  } catch (error) {
    if (req.signal.aborted) return new Response(null, { status: 499 });
    console.error("[chat] backend unreachable:", error);
    return errorStream("internal_error", model);
  }

  if (!upstream.ok) {
    const payload = (await upstream.json().catch(() => null)) as { error?: unknown } | null;
    const code = typeof payload?.error === "string" && BACKEND_ERROR_CODES.has(payload.error) ? payload.error : "internal_error";
    return errorStream(code, model);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "text/event-stream",
      "x-vercel-ai-ui-message-stream": upstream.headers.get("x-vercel-ai-ui-message-stream") ?? "v1",
      "cache-control": "no-cache",
    },
  });
}

export async function POST(req: Request) {
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await req.json());
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const target = resolveChatBackend();
  const requestedModel = isChatModel(body.model) ? body.model : defaultChatModel;
  if (target.kind === "backend") return proxyToBackend(target.backend, req, body, requestedModel);
  if (target.kind === "missing") {
    // Real visitors must never get mock answers: fail loudly so the misconfiguration shows up.
    console.error("[chat] CHAT_BACKEND binding is missing; set it in wrangler.jsonc, or CHAT_MOCK=1 for a demo");
    return errorStream("internal_error", requestedModel);
  }

  const messages = body.messages as unknown as ChatMessage[];
  const model = isChatModel(body.model) ? body.model : defaultChatModel;
  const ja = body.locale === "ja";
  const question = lastUserText(messages);
  const signal = req.signal;

  const stream = createUIMessageStream<ChatMessage>({
    async execute({ writer }) {
      writer.write({ type: "start", messageMetadata: { model, createdAt: Date.now() } });

      // Lets the UI's error state be exercised without a real failure.
      if (question.includes("/error")) {
        await sleep(300, signal);
        throw new Error("mock failure");
      }

      writer.write({ type: "data-retrieval", id: "retrieval", data: { status: "searching", query: question } });
      // "/slow" keeps retrieval pending, so tests can stop mid-stream deterministically.
      await sleep(question.includes("/slow") ? 15_000 : 700, signal);
      for (const doc of knowledgeBase) writer.write({ type: "source-document", ...doc });
      writer.write({
        type: "data-retrieval",
        id: "retrieval",
        data: { status: "done", query: question, count: knowledgeBase.length },
      });

      const answer = mockAnswer(question, attachedFiles(messages), model, ja);
      writer.write({ type: "text-start", id: "answer" });
      for (const delta of answer.match(/[\s\S]{1,4}/g) ?? []) {
        await sleep(12, signal);
        writer.write({ type: "text-delta", id: "answer", delta });
      }
      writer.write({ type: "text-end", id: "answer" });
      writer.write({ type: "finish", finishReason: "stop" });
    },
    // Log the real error server-side; the client only gets a generic code and
    // shows its own localized message.
    onError: (error) => {
      if (signal.aborted) return "aborted";
      console.error("[chat] stream failed:", error);
      return "internal_error";
    },
  });

  return createUIMessageStreamResponse({ stream });
}
