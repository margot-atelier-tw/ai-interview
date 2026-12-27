import type { Metadata } from "next"; // Metadata 型別：描述網頁標題、說明等資訊的格式
import { Cormorant_Garamond, Geist, Geist_Mono } from "next/font/google"; // 從 Google Fonts 載入字型（Next.js 會在建置時下載並自行託管，不會在使用者瀏覽時才連 Google）
import "./globals.css"; // 引入全域樣式（Tailwind 與設計系統的顏色、共用元件樣式）
import SiteFooter from "./_components/site-footer"; // 共用頁尾
import SiteHeader from "./_components/site-header"; // 共用頁首

const geistSans = Geist({ // 內文字型（無襯線）
  variable: "--font-geist-sans", // 以 CSS 變數的方式提供，globals.css 會用這個變數
  subsets: ["latin"], // 只載入拉丁字母
});

const geistMono = Geist_Mono({ // 等寬字型（目前頁面沒用到，保留給之後顯示程式碼等用途）
  variable: "--font-geist-mono", // CSS 變數名稱
  subsets: ["latin"], // 只載入拉丁字母
});

// [注意] 標題用的襯線字型（只含拉丁字母與數字）；中文標題由 globals.css 的 --font-serif 後備字型接手
const displayFont = Cormorant_Garamond({ // 標題用的襯線字型
  variable: "--font-display", // CSS 變數名稱
  subsets: ["latin"], // 只載入拉丁字母
  weight: ["500", "600", "700"], // 需要的字重
  display: "swap", // 字型載入前先用後備字型顯示，避免文字空白
});

export const metadata: Metadata = { // 網頁的標題與說明（出現在瀏覽器分頁與搜尋結果）
  title: "Rehearse・AI 面試排練", // 分頁標題
  description: "貼上職缺描述，和 AI 面試官實際對練，拿到評分、具體建議與每一題更好的回答方式。", // 網頁說明
};

export default function RootLayout({ children }: LayoutProps<"/">) { // 根版面：包住所有頁面
  return ( // 開始畫面
    <html
      lang="zh-Hant" // 宣告網頁語言為繁體中文（影響字型選擇、螢幕閱讀器與翻譯功能）
      className={`${geistSans.variable} ${geistMono.variable} ${displayFont.variable} h-full antialiased`} // 把三個字型變數掛上，並讓文字更平滑
    >
      {/* [注意] suppressHydrationWarning 只用來忽略瀏覽器擴充功能（如 ColorZilla 的 cz-shortcut-listen）
          在 <body> 注入的屬性，只對這一層元素生效，不會掩蓋子元素的 hydration 錯誤 */}
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        {/* 頁首：所有頁面共用 */}
        <SiteHeader />
        {/* 這裡會放入各個頁面的內容 */}
        {children}
        {/* 頁尾：所有頁面共用 */}
        <SiteFooter />
      </body>
    </html>
  );
}
