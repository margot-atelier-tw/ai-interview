import Link from "next/link"; // Next.js 的連結元件：站內跳轉不會整頁重新載入
import { BRAND_NAME } from "./brand"; // 品牌名稱

// [注意] 品牌標誌：金色圓框裡一個對話泡泡 + 品牌名；header 與 footer 共用
export default function Logo() { // 標誌元件
  return ( // 開始畫面
    <Link href="/" className="inline-flex items-center gap-3" aria-label={`${BRAND_NAME} 首頁`}>
      {/* 圖示（純裝飾，所以對螢幕閱讀器隱藏；名稱由 aria-label 提供） */}
      <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full border border-accent text-accent">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 21 12Z" />
          <path d="M9 11h6M9 14h3" />
        </svg>
      </span>
      {/* 品牌名：襯線字型 */}
      <span className="font-serif text-xl font-semibold tracking-wide">{BRAND_NAME}</span>
    </Link>
  );
}
