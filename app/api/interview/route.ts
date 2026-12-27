import { NextResponse } from "next/server"; // NextResponse：用來回傳 JSON 與狀態碼
import { parseInterviewInput, runInterview } from "@/lib/interview"; // 引入「驗證請求」與「出題／評分」的函式
import { API_KEY_HEADER, API_KEY_PATTERN } from "@/lib/interview-shared"; // 引入金鑰標頭名稱與格式規則
import { OpenAiError } from "@/lib/openai"; // 引入呼叫 OpenAI 時可能丟出的自訂錯誤
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"; // 引入限流檢查與取得呼叫者 IP 的函式

const RATE_LIMIT_MAX_REQUESTS = 10; // 每個 IP 在視窗內最多呼叫 10 次（一場 N 題的面試要呼叫 N + 1 次：N 次出題 + 1 次評分；真人回答需要時間，正常使用不會碰到上限）
const RATE_LIMIT_WINDOW_MS = 60_000; // 視窗長度 60 秒（60,000 毫秒）

// [注意] 用法：POST /api/interview，body：{ "jobDescription": "…", "totalQuestions": 3, "history": [{ "question": "…", "answer": "…" }] }
//        history 為空 → 回第 1 題；少於 totalQuestions 組 → 回下一題；剛好 totalQuestions 組 → 回最終評分
//        回應：{ type: "question", question, questionNumber } 或 { type: "evaluation", evaluation: { score, summary, strengths, improvements, answerGuides } }
// [注意] BYOK：OpenAI API key 由使用者放在請求標頭 x-openai-key 帶上來，費用由使用者自己的帳號負擔；伺服器不讀環境變數金鑰、不儲存、不記錄
// [注意] 限流仍保留：避免有人拿這個端點狂打（例如測試盜來的金鑰），每個 IP 每分鐘 10 次，超過回 429 並附 Retry-After 標頭
// [注意] 限流放在「格式驗證之後、呼叫 OpenAI 之前」：格式錯誤的請求不花錢，不計入次數
export async function POST(request: Request) { // 處理 POST /api/interview
  const apiKey = request.headers.get(API_KEY_HEADER)?.trim() ?? ""; // 從請求標頭取出使用者的金鑰；沒帶就是空字串
  if (!API_KEY_PATTERN.test(apiKey)) { // 沒帶，或格式明顯不對（例如貼錯、多了空白）
    return NextResponse.json({ error: "請先到「設定」輸入你的 OpenAI API Key" }, { status: 401 }); // 401：未提供有效憑證；前端會據此引導使用者去設定頁
  } // 結束金鑰檢查

  const body = await request.json().catch(() => null); // 讀取 JSON body；格式錯誤時不丟例外，改成 null
  const input = parseInterviewInput(body); // 驗證職缺描述、題數與問答紀錄
  if (!input) { // 驗證沒過
    return NextResponse.json({ error: "請求內容不正確，請確認職缺描述、題數與回答的長度" }, { status: 400 }); // 400：請求格式錯誤
  } // 結束檢查

  const limit = checkRateLimit(`interview:${getClientIp(request)}`, RATE_LIMIT_MAX_REQUESTS, RATE_LIMIT_WINDOW_MS); // 以「API 名稱 + IP」當 key 檢查這位呼叫者是否超過頻率
  if (!limit.allowed) { // 超過上限
    return NextResponse.json( // 回傳錯誤
      { error: `請求太頻繁，請 ${limit.retryAfterSeconds} 秒後再試` }, // 前端會直接顯示這句話
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }, // 429：請求過多；Retry-After 告訴對方幾秒後可重試
    ); // 結束錯誤回應
  } // 結束限流檢查

  try { // runInterview 可能丟出錯誤，用 try 包起來
    return NextResponse.json(await runInterview(input, apiKey)); // 出下一題或評分，成功就回傳結果
  } catch (error) { // 過程出錯
    if (error instanceof OpenAiError) { // 這是我們預期的錯誤（已經有適合給使用者看的訊息）
      return NextResponse.json({ error: error.message }, { status: error.status }); // 用該錯誤的訊息與狀態碼回應
    } // 結束判斷
    console.error("[interview] 未預期的錯誤", error); // 其他未預期的錯誤只記錄在伺服器
    return NextResponse.json({ error: "面試進行失敗，請稍後再試" }, { status: 500 }); // 回傳 500 與通用訊息
  } // 結束 try/catch
} // 結束 POST 函式
