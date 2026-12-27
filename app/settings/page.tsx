import type { Metadata } from "next"; // 頁面中繼資料型別
import SettingsForm from "./settings-form"; // 設定表單（客戶端元件）

export const metadata: Metadata = { // 這一頁專屬的分頁標題
  title: "設定・Rehearse", // 分頁標題
}; // 結束 metadata

// [注意] 伺服器元件，只負責排版；讀寫 localStorage 的邏輯在 settings-form.tsx
export default function SettingsPage() { // 設定頁（網址 /settings）
  return ( // 開始畫面
    <main className="flex flex-1 justify-center px-6 pb-24 pt-12 sm:pt-16">
      <section className="fade-up flex w-full max-w-2xl flex-col gap-10">
        <header className="flex flex-col gap-4">
          <p className="eyebrow">Settings</p>
          <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">設定</h1>
          <div aria-hidden="true" className="rule" />
          <p className="max-w-xl leading-7 text-muted">
            本服務採「自備金鑰」模式：請輸入你自己的 OpenAI API Key，面試產生的費用由你的 OpenAI 帳號支付。
          </p>
        </header>
        <SettingsForm />
      </section>
    </main>
  );
}
