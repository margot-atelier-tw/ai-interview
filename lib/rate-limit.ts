// [注意] 滑動視窗限流：只計算「最近 windowMs 毫秒內」的請求次數，沒有「整點重置」造成的瞬間爆量問題
// [雷區] 資料存在記憶體，伺服器重啟會歸零；多程序或多台機器部署時各自計算，實際上限會變成「上限 × 機器數」，
//        屆時要改用 Redis 等共用儲存
// [雷區] 掛在 globalThis 上，避免開發模式 HMR 重新載入模組時清空
const globalLimit = globalThis as unknown as { rateLimitHits?: Map<string, number[]> }; // 把全域物件當作有 rateLimitHits 欄位來使用（型別斷言）
globalLimit.rateLimitHits ??= new Map(); // 第一次載入才建立 Map；HMR 重新載入時沿用舊的
const hitsByKey = globalLimit.rateLimitHits; // key（例如 "mbti:1.2.3.4"）→ 最近每次請求的時間戳記陣列（毫秒）

const SWEEP_THRESHOLD = 1000; // Map 超過 1000 個 key 時，順便清掉已經過期的 key，避免記憶體無限成長

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number }; // 檢查結果：放行，或拒絕並附上「幾秒後可再試」

export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult { // 檢查 key 在視窗內是否已超過 limit 次；沒超過就記錄這一次
  const now = Date.now(); // 現在時間（毫秒時間戳記）
  const recentHits = (hitsByKey.get(key) ?? []).filter((time) => now - time < windowMs); // 取出這個 key 的紀錄，只保留視窗內的

  if (recentHits.length >= limit) { // 視窗內次數已達上限
    hitsByKey.set(key, recentHits); // 存回清掉過期紀錄後的陣列
    const retryAfterMs = recentHits[0] + windowMs - now; // 最舊的一次紀錄滑出視窗的時間，就是下次可以再試的時間
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) }; // 拒絕；秒數無條件進位且至少 1 秒
  } // 結束上限判斷

  recentHits.push(now); // 沒超過上限，記錄這一次請求
  hitsByKey.set(key, recentHits); // 存回 Map

  if (hitsByKey.size > SWEEP_THRESHOLD) { // key 數量太多時才清理，平常不花額外時間
    for (const [otherKey, hits] of hitsByKey) { // 逐一檢查所有 key
      if (now - hits[hits.length - 1] >= windowMs) hitsByKey.delete(otherKey); // 最新一次紀錄都已經過期，整個 key 刪除
    } // 結束迴圈
  } // 結束清理

  return { allowed: true }; // 放行
} // 結束 checkRateLimit

export function getClientIp(request: Request): string { // 取得呼叫者的 IP，當作限流的對象
  // [雷區] x-forwarded-for 可以被使用者偽造：只有伺服器前面有可信任的反向代理（Nginx、Vercel 等）會覆寫它時才可靠；
  //        直接對外開放時，攻擊者每次換一個假 IP 就能繞過限流
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim(); // x-forwarded-for 可能是 "用戶IP, 代理1, 代理2"，取第一個
  return forwarded || request.headers.get("x-real-ip") || "unknown"; // 依序嘗試 x-forwarded-for、x-real-ip；都沒有（例如本機開發）就共用 "unknown"
} // 結束 getClientIp
