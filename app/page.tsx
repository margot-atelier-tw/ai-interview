import Link from "next/link"; // 站內連結
import { APP_PATH } from "./_components/brand"; // 面試功能的網址

// [注意] 這是產品介紹首頁（landing page），純靜態內容的伺服器元件，沒有任何狀態或 API 呼叫
// [注意] 頁面上只寫「真的做得到」的功能與數字（1～10 題、0～100 分、每題建議）；不放虛構的使用者見證或用戶數
// [注意] 頁首與頁尾由 app/layout.tsx 提供

const FEATURES = [ // 功能特色卡片的資料；每一項在畫面上會變成一張卡
  { no: "01", title: "依職缺量身出題", body: "貼上真實的職缺描述，面試官會從該職位最核心的能力與經驗切入，而不是丟給你一份通用題庫。" }, // 客製出題
  { no: "02", title: "追問，或換個主題", body: "每一題都會參考你上一題的回答：說得不夠清楚就深入追問，講完了就換一個面向，節奏像真人面試。" }, // 追問或換題
  { no: "03", title: "題數自己決定", body: "時間少就練 1 題熱身，想完整演練就選到 10 題。開始前自由選擇，不必被固定流程綁住。" }, // 自選題數
  { no: "04", title: "評分與具體建議", body: "答完後得到 0～100 分的評分、總評、優點與改進方向，並盡量引用你回答中的內容，而不是空泛的鼓勵。" }, // 評分
  { no: "05", title: "每一題的更好說法", body: "每題都附上回答思路與範例說法。範例只重整你已說過的事實，缺少的細節用【】留給你自己填，不替你編造經歷。" }, // 每題建議
  { no: "06", title: "不留下面試紀錄", body: "伺服器不儲存你的對話。重新整理頁面，這場面試就結束，適合放心地練習與犯錯。" }, // 隱私
]; // 結束 FEATURES

const STEPS = [ // 使用流程的資料
  { title: "貼上職缺描述", body: "把想應徵的職缺內容貼進來，選擇這場面試要問幾題。" }, // 第一步
  { title: "像真的一樣回答", body: "面試官一次問一題，你寫下回答，再決定接著追問還是換題。" }, // 第二步
  { title: "拿到評分與改進方向", body: "最後一題送出後，立刻看到分數、建議，以及每一題更好的回答方式。" }, // 第三步
]; // 結束 STEPS

const FAQS = [ // 常見問題的資料
  { q: "需要註冊或登入嗎？", a: "不需要註冊，但需要自備 OpenAI API Key：先到「設定」輸入你自己的金鑰，之後就能開始。" }, // 不用註冊，但要金鑰
  { q: "費用怎麼算？我的金鑰安全嗎？", a: "面試產生的 OpenAI 費用由你自己的帳號支付。金鑰只存在你的瀏覽器，每次請求會經由我們的伺服器轉送給 OpenAI，伺服器不儲存也不記錄。建議使用專用金鑰並在 OpenAI 後台設定用量上限。" }, // BYOK 費用與安全
  { q: "我輸入的內容會被保存嗎？", a: "伺服器不會儲存你的職缺描述或回答；面試狀態只存在你的瀏覽器，重新整理就會清空。不過為了產生題目與評分，內容會傳送給 OpenAI 處理，請不要輸入機密或敏感的個人資料。" }, // 隱私
  { q: "AI 給的分數準嗎？", a: "分數是 AI 依你的回答與職缺內容做出的判斷，用來看出相對的強弱與可改進之處，不代表真實面試的結果；同一份回答重跑，分數也可能有些落差。" }, // 準確度
  { q: "範例回答可以直接背嗎？", a: "不建議。範例是幫你整理結構與表達方式，缺少的細節會用【】標出，請換成你自己真實的經驗再使用。" }, // 範例回答
  { q: "可以練哪些職位？", a: "任何有職缺描述的職位都可以。描述越具體，題目就越貼近真實面試。" }, // 適用範圍
]; // 結束 FAQS

function ArrowIcon() { // 箭頭圖示（用在按鈕上，純裝飾）
  return ( // 開始畫面
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function SectionHeading({ eyebrow, title, id }: { eyebrow: string; title: string; id: string }) { // 各區塊共用的標題樣式
  return ( // 開始畫面
    <div className="flex max-w-2xl flex-col gap-4">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
        {title}
      </h2>
      <div aria-hidden="true" className="rule" />
    </div>
  );
}

function PreviewCard() { // 主視覺右側的「示意畫面」：用靜態內容示範面試結果長什麼樣子
  return ( // 開始畫面
    <div className="card flex flex-col gap-6" aria-label="產品畫面示意">
      {/* 卡片頂端：標籤，明確標示這是示意而非真實使用者資料 */}
      <div className="flex items-center justify-between">
        <p className="eyebrow">面試評分</p>
        <span className="rounded-full border border-line px-3 py-1 text-xs text-muted">範例畫面</span>
      </div>
      {/* 分數 */}
      <div className="flex items-end gap-4">
        <p className="font-serif text-7xl font-semibold leading-none text-accent lining-nums tabular-nums">85</p>
        <p className="pb-2 text-sm text-muted">滿分 100・表現良好</p>
      </div>
      {/* 示範題目 */}
      <div className="flex flex-col gap-3 border-t border-line pt-5">
        <p className="eyebrow">第 2 題 / 共 3 題</p>
        <p className="font-serif text-lg font-semibold leading-8">你提到用分散式鎖避免超賣，能說明實作時遇到的挑戰嗎？</p>
      </div>
      {/* 示範建議 */}
      <div className="flex flex-col gap-2 rounded-xl bg-accent-soft p-4">
        <p className="eyebrow">建議的回答方式</p>
        <p className="text-sm leading-7">先說情境與目標，再講你採取的做法，最後補上成果：【具體數據】。</p>
      </div>
    </div>
  );
}

export default function Home() { // 首頁（網址 /）
  return ( // 開始畫面
    <main className="flex flex-1 flex-col">
      {/* ===== 主視覺 Hero：一句話說明價值 + 兩個按鈕 + 產品示意 ===== */}
      <section className="mx-auto grid w-full max-w-6xl items-center gap-14 px-6 pb-24 pt-16 sm:pt-24 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="fade-up flex flex-col gap-8">
          <p className="eyebrow">AI Interview Rehearsal</p>
          <h1 className="font-serif text-5xl font-semibold leading-[1.15] tracking-tight sm:text-6xl">
            正式面試之前，
            <br />
            先<span className="text-accent">排練</span>一次。
          </h1>
          <p className="max-w-xl text-lg leading-8 text-muted">
            貼上職缺描述，AI 面試官會像真人一樣提問、追問。答完立刻拿到評分、具體建議，以及每一題更好的回答方式。
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {/* 主要行動：進入面試功能 */}
            <Link href={APP_PATH} className="btn btn--primary btn--lg">
              開始模擬面試
              <ArrowIcon />
            </Link>
            {/* 次要行動：捲動到流程說明 */}
            <Link href="/#how" className="btn btn--ghost btn--lg">
              了解運作方式
            </Link>
          </div>
          <p className="text-sm text-muted">免註冊・自備 OpenAI 金鑰・不儲存你的面試內容</p>
        </div>
        <div className="fade-up">
          <PreviewCard />
        </div>
      </section>

      {/* ===== 功能特色：六張卡片 ===== */}
      <section id="features" aria-labelledby="features-title" className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-6 py-24">
          <SectionHeading eyebrow="Features" title="不只是出題，是完整的一場演練" id="features-title" />
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <li key={feature.no} className="card card--lift flex flex-col gap-4">
                {/* 編號：金色襯線數字，營造編輯感 */}
                <p className="font-serif text-3xl font-semibold text-accent lining-nums tabular-nums">{feature.no}</p>
                <h3 className="font-serif text-xl font-semibold">{feature.title}</h3>
                <p className="text-sm leading-7 text-muted">{feature.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== 使用流程：三個步驟 ===== */}
      <section id="how" aria-labelledby="how-title" className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-6 py-24">
          <SectionHeading eyebrow="How it works" title="三個步驟，幾分鐘完成一場演練" id="how-title" />
          <ol className="grid gap-10 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex flex-col gap-4 border-t border-accent pt-6">
                <p className="font-serif text-5xl font-semibold text-accent lining-nums tabular-nums">{index + 1}</p>
                <h3 className="font-serif text-xl font-semibold">{step.title}</h3>
                <p className="text-sm leading-7 text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ===== 常見問題：用原生 details，不需要 JavaScript 就能展開 ===== */}
      <section id="faq" aria-labelledby="faq-title" className="border-t border-line">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-12 px-6 py-24">
          <SectionHeading eyebrow="FAQ" title="常見問題" id="faq-title" />
          <div className="flex flex-col">
            {FAQS.map((item) => (
              <details key={item.q} className="group border-b border-line py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {item.q}
                  {/* 加號：展開時旋轉成叉號 */}
                  <span aria-hidden="true" className="text-xl text-accent transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ===== 結尾行動呼籲 ===== */}
      <section className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-8 px-6 py-28 text-center">
          <h2 className="max-w-2xl font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            下一場面試，從這裡<span className="text-accent">開始準備</span>。
          </h2>
          <p className="max-w-lg leading-8 text-muted">貼上職缺，選好題數，幾分鐘後你就知道自己的強項與要補強的地方。</p>
          <Link href={APP_PATH} className="btn btn--primary btn--lg">
            立即開始
            <ArrowIcon />
          </Link>
        </div>
      </section>
    </main>
  );
}
