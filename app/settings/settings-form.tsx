"use client"; // 客戶端元件：要讀寫 localStorage 與處理輸入

import Link from "next/link"; // 站內連結
import { useState } from "react"; // 狀態 Hook
import { clearApiKey, maskApiKey, saveApiKey, useApiKey } from "@/lib/api-key-store"; // 金鑰的存取工具
import { API_KEY_PATTERN } from "@/lib/interview-shared"; // 金鑰格式規則
import { APP_PATH } from "../_components/brand"; // 面試頁網址

// [注意] 設定頁：使用者在這裡輸入自己的 OpenAI API key，存進「自己瀏覽器」的 localStorage
// [注意] 輸入框用 type="password" 避免被旁人看到；儲存後畫面只顯示遮住中間的版本，不會再顯示完整金鑰
export default function SettingsForm() { // 設定表單
  const savedKey = useApiKey(); // 目前已儲存的金鑰（沒有為 null）
  const [input, setInput] = useState(""); // 輸入框的內容
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null); // 儲存結果的提示

  const trimmed = input.trim(); // 去掉前後空白（貼上時常會多帶換行或空格）
  const isValid = API_KEY_PATTERN.test(trimmed); // 格式是否正確

  function handleSave(event: React.SubmitEvent<HTMLFormElement>) { // 按下「儲存」
    event.preventDefault(); // 阻止表單整頁送出
    if (!isValid) { // 格式不對就不存
      setMessage({ kind: "error", text: "格式不正確：OpenAI API Key 應該以 sk- 開頭，且不含空白" }); // 顯示錯誤
      return; // 結束
    } // 結束檢查
    if (saveApiKey(trimmed)) { // 寫入 localStorage
      setInput(""); // 清空輸入框，不讓完整金鑰繼續留在畫面上
      setMessage({ kind: "ok", text: "已儲存在這個瀏覽器" }); // 成功提示
    } else { // 寫入失敗（例如瀏覽器禁用了儲存空間）
      setMessage({ kind: "error", text: "無法儲存：你的瀏覽器可能停用了本機儲存空間（例如某些隱私模式）" }); // 失敗提示
    } // 結束判斷
  } // 結束 handleSave

  function handleClear() { // 按下「刪除金鑰」
    clearApiKey(); // 從 localStorage 移除
    setMessage({ kind: "ok", text: "已從這個瀏覽器刪除" }); // 提示
  } // 結束 handleClear

  return ( // 開始畫面
    <div className="flex flex-col gap-8">
      {/* 目前狀態 */}
      <div className="card flex flex-col gap-3">
        <p className="eyebrow">目前狀態</p>
        {savedKey === undefined ? ( // 還在讀取瀏覽器儲存空間
          <p className="text-sm text-muted">讀取中…</p>
        ) : savedKey ? ( // 已設定
          <>
            <p className="font-mono text-sm">{maskApiKey(savedKey)}</p>
            <p className="text-sm text-muted">已設定，可以開始模擬面試。</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href={APP_PATH} className="btn btn--primary btn--sm">前往模擬面試</Link>
              <button type="button" onClick={handleClear} className="btn btn--ghost btn--sm">刪除金鑰</button>
            </div>
          </>
        ) : ( // 未設定
          <p className="text-sm text-muted">尚未設定。請在下方輸入你的 OpenAI API Key。</p>
        )}
      </div>

      {/* 輸入表單 */}
      <form onSubmit={handleSave} className="card flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <label htmlFor="api-key" className="text-sm font-medium">
            OpenAI API Key
          </label>
          <input
            id="api-key"
            type="password" // 輸入內容顯示成圓點
            value={input} // 受控元件
            onChange={(event) => setInput(event.target.value)} // 每次輸入就更新 state
            autoComplete="off" // 不要讓瀏覽器自動填入或記住
            spellCheck={false} // 關閉拼字檢查，避免把金鑰送給拼字服務
            placeholder="sk-..."
            className="field font-mono"
          />
          <p className="text-sm text-muted">
            到 <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-4">OpenAI 後台</a> 建立。費用會算在你自己的 OpenAI 帳號。
          </p>
        </div>
        <div className="flex items-center justify-between gap-4">
          {/* 狀態提示；aria-live 讓螢幕閱讀器會唸出來 */}
          <p role="status" aria-live="polite" className={message?.kind === "error" ? "text-sm text-danger" : "text-sm text-success"}>
            {message?.text}
          </p>
          <button type="submit" disabled={!isValid} className="btn btn--primary">
            儲存
          </button>
        </div>
      </form>

      {/* 安全說明：誠實告知金鑰會經過我們的伺服器 */}
      <section className="flex flex-col gap-3 text-sm leading-7 text-muted" aria-label="安全說明">
        <p className="eyebrow">關於你的金鑰</p>
        <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-accent">
          <li>金鑰只儲存在你這個瀏覽器的 localStorage，我們的資料庫不會保存它。</li>
          <li>每次面試請求時，金鑰會透過我們的伺服器轉送給 OpenAI；伺服器不會儲存或記錄它。</li>
          <li>請使用專門給這個用途建立的金鑰，並在 OpenAI 後台設定用量上限；不用時可隨時在此刪除，或到後台停用。</li>
          <li>請不要在公用或不信任的電腦上儲存金鑰。</li>
        </ul>
      </section>
    </div>
  );
}
