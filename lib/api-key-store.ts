"use client"; // 只能在瀏覽器使用（會碰 localStorage）

import { useSyncExternalStore } from "react"; // React 內建：讓元件「訂閱」瀏覽器儲存空間的變化，並避免伺服器渲染與瀏覽器首次渲染不一致
import { API_KEY_STORAGE_KEY } from "@/lib/interview-shared"; // localStorage 裡金鑰的名稱

// [注意] BYOK：使用者的 OpenAI API key 只存在「他自己瀏覽器」的 localStorage，我們的伺服器不存
// [雷區] localStorage 任何同網域的 JavaScript 都讀得到：若網站有 XSS 漏洞，金鑰就會外洩；所以本專案不引入來路不明的第三方腳本，也不要用 dangerouslySetInnerHTML
// [雷區] 不要把金鑰寫進 console.log、網址或錯誤訊息

const CHANGE_EVENT = "rehearse:api-key-change"; // 同一個分頁內金鑰被修改時用的自訂事件（storage 事件只會通知「其他分頁」，所以同頁要自己發）

function subscribe(onChange: () => void): () => void { // 訂閱金鑰變化；回傳「取消訂閱」的函式
  window.addEventListener("storage", onChange); // 其他分頁修改 localStorage 時通知
  window.addEventListener(CHANGE_EVENT, onChange); // 本分頁修改金鑰時通知
  return () => { // 元件卸載時取消訂閱，避免記憶體洩漏
    window.removeEventListener("storage", onChange); // 取消其他分頁的通知
    window.removeEventListener(CHANGE_EVENT, onChange); // 取消本分頁的通知
  }; // 結束取消訂閱函式
} // 結束 subscribe

export function readApiKey(): string | null { // 讀取目前存的金鑰；沒有或無法讀取就回傳 null
  try { // 隱私模式或被禁用時，存取 localStorage 可能丟例外
    return window.localStorage.getItem(API_KEY_STORAGE_KEY); // 取出金鑰
  } catch { // 無法存取
    return null; // 當作沒有設定
  } // 結束 try/catch
} // 結束 readApiKey

export function saveApiKey(key: string): boolean { // 儲存金鑰；成功回傳 true
  try { // 可能因為空間已滿或被禁用而失敗
    window.localStorage.setItem(API_KEY_STORAGE_KEY, key); // 寫入 localStorage
    window.dispatchEvent(new Event(CHANGE_EVENT)); // 通知本分頁所有訂閱者
    return true; // 成功
  } catch { // 失敗
    return false; // 讓呼叫端顯示錯誤
  } // 結束 try/catch
} // 結束 saveApiKey

export function clearApiKey(): void { // 刪除金鑰
  try { // 同樣可能失敗
    window.localStorage.removeItem(API_KEY_STORAGE_KEY); // 從 localStorage 移除
    window.dispatchEvent(new Event(CHANGE_EVENT)); // 通知本分頁所有訂閱者
  } catch { // 失敗就算了
    // 無法存取儲存空間時沒有東西可刪，不需要處理
  } // 結束 try/catch
} // 結束 clearApiKey

export function useApiKey(): string | null | undefined { // React Hook：取得目前的金鑰，金鑰變動時元件會自動更新；回傳 undefined = 還在讀取（伺服器渲染或剛載入）、null = 確定沒設定、字串 = 已設定
  return useSyncExternalStore(subscribe, readApiKey, () => undefined); // 第三個參數是「伺服器渲染時的值」：伺服器看不到 localStorage，所以回 undefined（未知），避免已設定金鑰的人看到「請先設定」一閃而過
} // 結束 useApiKey

export function maskApiKey(key: string): string { // 把金鑰遮住中間，只顯示頭尾，用在畫面上確認「已設定」
  return key.length <= 12 ? "••••••••" : `${key.slice(0, 7)}••••••••${key.slice(-4)}`; // 太短就全遮；否則留前 7 碼與後 4 碼
} // 結束 maskApiKey
