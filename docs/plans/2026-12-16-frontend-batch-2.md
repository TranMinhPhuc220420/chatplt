# Frontend đợt 2: SITE_URL, cảnh báo placeholder, IP cho rate limit, "Hỏi về dự án này", feedback 👍/👎

Nguồn: bản đánh giá "Đánh giá chatplt và chatplt-backend" (H2, H3, tính năng 1 và 2).
Phạm vi: chỉ frontend. Không đụng `src/app/api/chat/route.ts` và `wrangler.jsonc` (phần backend, session khác làm).
Nhánh: `claude/happy-ramanujan-stv0oc` (tạo từ `main` @ `7fb9c5f`), một commit cho mỗi việc, một PR.

## Test

- **Unit:** thêm `npm run test:unit` = `node --test` (Node 22.18+ chạy được `.ts` không cần thêm dependency). Chỉ test các hàm thuần, không import `@/…`. CI chạy trong job `check`.
- **E2E:** Playwright hiện có, chạy trên production build (`npm run build && npm run test:e2e`) với mock `/api/chat`.

## 1. SITE_URL an toàn

Vấn đề: `site.url = NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"`; production build thiếu biến này thì canonical, hreflang, sitemap, robots, RSS, OG đều trỏ về localhost.

- `src/content/site-url.ts`: hàm thuần `resolveSiteUrl(env)`, thứ tự:
  1. `NEXT_PUBLIC_SITE_URL` (nếu là URL http(s) hợp lệ; bỏ `/` cuối).
  2. `VERCEL_PROJECT_PRODUCTION_URL` (build trên Vercel).
  3. Không phải production (`next dev`) → `http://localhost:3000`.
  4. Còn lại (mọi production build, kể cả Workers Builds của nhánh preview) → `PRODUCTION_URL` khai báo trong `site.ts`.
- Vì sao không suy URL từ `WORKERS_CI_BRANCH`: URL preview của Workers cần subdomain tài khoản (không có trong env build), và canonical của bản preview *nên* trỏ về production để không bị tính là nội dung trùng. Biến này chỉ được in ra trong cảnh báo build.
- `site.ts` truyền từng biến bằng tên đầy đủ (`process.env.NEXT_PUBLIC_SITE_URL`, …) để Next vẫn inline được.
- Test: unit cho `resolveSiteUrl`; e2e đọc `/sitemap.xml`, `/robots.txt`, RSS, canonical/hreflang/`og:url` của trang chủ, case study, blog và khẳng định không chứa `localhost` / `127.0.0.1`.

## 2. Cảnh báo placeholder khi build production

- `src/content/site-check.ts`: hàm thuần `findPlaceholders(site)` trả về danh sách vấn đề: tên "Your Name", handle "yourname", email/URL `example.com` / `yourname.dev`, link mạng xã hội chỉ là trang chủ (`https://github.com/`).
- `next.config.ts`: ở phase `PHASE_PRODUCTION_BUILD` in cảnh báo (một lần) kèm `PRODUCTION_URL` đang dùng và nhánh (`WORKERS_CI_BRANCH`). Đặt `SITE_CHECK=strict` thì build fail (bật cho production khi nội dung thật đã vào).
- `npm run check:site`: exit 1 nếu còn placeholder, để pipeline ingest (repo backend) gọi trước khi index.
- Nội dung thật do Phúc cung cấp sau; PR này không sửa `site.ts` ngoài phần URL.
- Test: unit cho `findPlaceholders` (dữ liệu giả và dữ liệu "thật").

## 3. Rate limit lấy IP từ `cf-connecting-ip`

- `src/lib/client-ip.ts`: hàm thuần `clientIp(headers, onCloudflare)`.
  - Trên Cloudflare Workers (`navigator.userAgent === "Cloudflare-Workers"`): chỉ tin `cf-connecting-ip` (Cloudflare tự đặt, client không ghi đè được).
  - Ngoài Cloudflare (Docker/Cloud Run, Vercel, local): không tin `cf-connecting-ip` (ở đó client tự gửi được), lấy phần tử **cuối** của `x-forwarded-for` (do proxy gần nhất thêm vào), không còn lấy phần tử đầu.
  - Không có gì → `"unknown"` (như cũ).
- `rate-limit.ts` dùng hàm này; sign-in, sign-up, contact không phải sửa.
- Ngoài phạm vi (ghi trong PR): bộ đếm vẫn nằm trong memory từng isolate; chuyển sang Rate Limiting binding/KV cần sửa `wrangler.jsonc`.
- Test: unit cho các trường hợp giả mạo header.

## 4. Câu hỏi gợi ý + nút "Hỏi về dự án này"

- Dictionary EN/JA: `askAssistant` (tiêu đề, nút cho case study / bài blog, 3 câu hỏi mẫu mỗi loại dùng `{title}`).
- `src/components/chat/AskAssistant.tsx` (server component, link thuần, không cần JS): nút chính + các chip câu hỏi, đều là link `/{lang}/chat?q=<câu hỏi>`.
- Đặt sau phần nội dung của case study và bài blog.
- `ChatApp`: khi mở `/chat?q=…` thì đọc `q` phía client (giữ route static, giống `location.ts`), cắt 1000 ký tự, xoá query khỏi URL (`replaceState`), điền vào composer và đặt con trỏ; **không** tự gửi.
- Chưa gửi "ngữ cảnh trang" cho backend vì cần sửa `route.ts`; câu hỏi đã chứa tiêu đề nên retrieval vẫn bám đúng tài liệu. Ghi lại để làm cùng backend.
- Test e2e (EN case study, JA blog, chip gợi ý, gửi và nhận câu trả lời mock).

## 5. Feedback 👍/👎

- `StoredConversation.feedback?: Record<messageId, "up" | "down">`; `conversations.setFeedback()` không đổi `updatedAt`; `save()` dọn feedback của tin không còn (sau regenerate/sửa).
- `src/lib/chat/feedback.ts`: interface `FeedbackAdapter` + adapter no-op (thay bằng `POST /feedback` khi backend chốt), `recordFeedback()` lưu store, phát DOM event `chat:feedback`, gọi adapter và nuốt lỗi.
- `MessageView`: hai nút có `aria-pressed`, bấm lại để bỏ chọn, đổi lựa chọn được; hàng nút luôn hiện khi đã chọn.
- Test e2e: chọn 👍, reload vẫn còn, đổi sang 👎, bỏ chọn, kiểm tra payload event.

## Kiểm tra trước khi mở PR

`npm run lint`, `npm run typecheck`, `npm run test:unit`, `npm run build`, `npm run test:e2e` (cả desktop và mobile).
