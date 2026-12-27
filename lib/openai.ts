// [注意] 只能在伺服器端使用（會讀取 OPENAI_API_KEY），不要在 "use client" 的元件中引入
// [注意] 環境變數：OPENAI_API_KEY（必填）、OPENAI_MODEL（選填，聊天模型，預設 gpt-4o-mini）、OPENAI_BASE_URL（選填，預設官方網址）
// [注意] 共用給 lib/interview.ts（聊天 JSON）：負責「呼叫 OpenAI」與錯誤處理；內容驗證由各自的呼叫端負責
// [雷區] 不要把使用者的輸入或 API key 寫進 console.log，輸入屬於個人隱私，key 外洩會被盜刷

export class OpenAiError extends Error { // 自訂錯誤，帶有要回給前端的 HTTP 狀態碼
  constructor(message: string, public status: number) { // message：給使用者看的訊息；status：HTTP 狀態碼
    super(message); // 呼叫父類別 Error 的建構子，設定錯誤訊息
  } // 結束建構子
} // 結束 OpenAiError

export async function postOpenAi(path: string, payload: object, timeoutMs: number): Promise<unknown> { // 對 OpenAI 發出 POST 請求並回傳解析後的 JSON；所有錯誤統一轉成 OpenAiError
  const apiKey = process.env.OPENAI_API_KEY; // 從環境變數讀取 API key（定義在 .env.local）
  if (!apiKey) { // 沒設定 key
    console.error("[openai] 缺少環境變數 OPENAI_API_KEY"); // 只在伺服器 log 記錄原因，不洩漏給前端
    throw new OpenAiError("伺服器尚未設定 OpenAI 金鑰", 500); // 回傳 500（伺服器設定問題）
  } // 結束檢查

  const baseUrl = process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1"; // API 網址，預設官方，可用環境變數換成代理

  let response: Response; // 先宣告，才能在 try 外面使用
  try { // 網路請求可能失敗或逾時，用 try 包起來
    response = await fetch(`${baseUrl}${path}`, { // 呼叫 OpenAI API
      method: "POST", // 送出資料用 POST
      headers: { // 請求標頭
        "Content-Type": "application/json", // 告知內容是 JSON
        Authorization: `Bearer ${apiKey}`, // 用 API key 驗證身分
      }, // 結束標頭
      body: JSON.stringify(payload), // 請求內容由呼叫端決定
      signal: AbortSignal.timeout(timeoutMs), // 超過指定時間就中止，避免請求卡住
    }); // 結束 fetch
  } catch { // 連線失敗或逾時
    throw new OpenAiError("無法連線到 OpenAI，請稍後再試", 502); // 502：上游服務出問題
  } // 結束 try/catch

  if (!response.ok) { // OpenAI 回傳了錯誤狀態碼（例如 key 錯誤 401、額度用完 429）
    const errorBody = await response.json().catch(() => null); // 讀取 OpenAI 的錯誤內容；格式錯誤時改成 null
    const errorCode: string | undefined = errorBody?.error?.code ?? errorBody?.error?.type; // 取出錯誤代碼（例如 credit_balance_exhausted），不記錄 message 以免含有金鑰片段或使用者輸入
    console.error(`[openai] OpenAI 回應錯誤，狀態碼 ${response.status}，代碼 ${errorCode ?? "未知"}`); // 記錄狀態碼與代碼，方便排查
    if (response.status === 401) { // 401：金鑰無效
      throw new OpenAiError("OpenAI 金鑰無效，請檢查 OPENAI_API_KEY", 502); // 這是設定問題，直接告訴使用者
    } // 結束 401 判斷
    if (response.status === 400 && (errorCode === "content_policy_violation" || errorCode === "moderation_blocked")) { // 400 且代碼是內容政策：使用者的描述被 OpenAI 審核擋下
      throw new OpenAiError("這段描述可能違反 OpenAI 的內容政策，請換個說法再試", 400); // 這是使用者端的問題，回 400 讓他修改描述
    } // 結束內容政策判斷
    if (response.status === 429 && errorBody?.error?.type === "insufficient_quota") { // 429 且類型是額度不足：帳號沒餘額
      throw new OpenAiError("OpenAI 帳號額度不足，請到 OpenAI 後台儲值", 502); // 與「請求太頻繁」區分開來
    } // 結束額度判斷
    if (response.status === 429) { // 其他 429：短時間請求太多
      throw new OpenAiError("OpenAI 請求太頻繁，請稍後再試", 502); // 提示稍後再試
    } // 結束 429 判斷
    throw new OpenAiError("OpenAI 處理失敗，請稍後再試", 502); // 其他錯誤回統一的訊息，不洩漏細節
  } // 結束檢查

  const data = await response.json().catch(() => null); // 解析 OpenAI 的回應；格式錯誤時改成 null
  if (data === null) { // 回應不是合法 JSON
    throw new OpenAiError("OpenAI 回應格式不正確，請再試一次", 502); // 502：上游回傳了無法使用的內容
  } // 結束檢查
  return data; // 回傳解析後的 JSON（型別未知，呼叫端必須再驗證）
} // 結束 postOpenAi

type JsonRequest = { // 呼叫聊天模型並要求 JSON 回覆時需要提供的參數
  systemPrompt: string; // 系統指示（決定 AI 的角色與輸出規則）
  userContent: string; // 使用者的輸入內容
  schemaName: string; // 這個 JSON 結構的名稱（OpenAI 要求提供，只能用英文、數字、底線）
  schema: object; // 要求 OpenAI 回傳的 JSON Schema
  timeoutMs?: number; // 最多等待幾毫秒（選填，預設 30 秒）；輸出內容很長的請求要調高
}; // 結束 JsonRequest

export async function requestOpenAiJson({ systemPrompt, userContent, schemaName, schema, timeoutMs = 30_000 }: JsonRequest): Promise<unknown> { // 呼叫聊天模型，回傳解析後的 JSON（型別未知，呼叫端必須再驗證）
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini"; // 使用的模型，預設 gpt-4o-mini，可用環境變數更換

  const data = (await postOpenAi( // 呼叫 Chat Completions API
    "/chat/completions", // 聊天 API 的路徑
    { // 請求內容
      model, // 使用的模型
      messages: [ // 對話內容
        { role: "system", content: systemPrompt }, // 系統指示
        { role: "user", content: userContent }, // 使用者的輸入
      ], // 結束對話內容
      response_format: { // 要求 OpenAI 一定要回 JSON，且符合我們的結構
        type: "json_schema", // 使用 JSON Schema 格式
        json_schema: { name: schemaName, strict: true, schema }, // strict：嚴格遵守 schema
      }, // 結束 response_format
    }, // 結束請求內容
    timeoutMs, // 最多等待的時間（呼叫端可調整，預設 30 秒）
  )) as { choices?: { message?: { content?: string } }[] }; // 把回應當作聊天回應的結構來讀取

  try { // JSON.parse 遇到格式錯誤會丟例外
    return JSON.parse(data?.choices?.[0]?.message?.content as string); // 取出 AI 產生的文字（應該是 JSON 字串）並轉成物件
  } catch { // 內容不是合法 JSON
    throw new OpenAiError("OpenAI 回應格式不正確，請再試一次", 502); // 502：上游回傳了無法使用的內容
  } // 結束 try/catch
} // 結束 requestOpenAiJson
