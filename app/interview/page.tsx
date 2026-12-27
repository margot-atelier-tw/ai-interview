import type { Metadata } from "next"; // 頁面中繼資料型別
import InterviewSimulator from "./interview-simulator"; // 面試模擬器（客戶端元件，所有互動都在裡面）

export const metadata: Metadata = { // 這一頁專屬的標題（會套用到瀏覽器分頁）
  title: "開始模擬面試・Rehearse", // 分頁標題
}; // 結束 metadata

// [注意] 這個檔案是伺服器元件，只負責排版與標題文字；所有會變動的狀態與互動都在 interview-simulator.tsx
// [注意] 頁首與頁尾由 app/layout.tsx 提供，這裡不用再放
export default function InterviewPage() { // 面試頁（網址 /interview）
  return ( // 開始畫面
    <main className="flex flex-1 justify-center px-6 pb-24 pt-12 sm:pt-16">
      <section className="fade-up flex w-full max-w-2xl flex-col gap-10">
        <header className="flex flex-col gap-4">
          <p className="eyebrow">AI Interview</p>
          <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            模擬面試
          </h1>
          {/* 標題下方的短金線（純裝飾） */}
          <div aria-hidden="true" className="rule" />
          <p className="max-w-xl leading-7 text-muted">
            貼上你想應徵的職缺描述，選擇題數，AI 面試官會依序提問，每題可能是追問，也可能換一個主題。答完之後，會給你評分、具體建議，以及每一題更好的回答方式。
          </p>
        </header>
        <InterviewSimulator />
      </section>
    </main>
  );
}
