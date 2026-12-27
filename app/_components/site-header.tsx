import Link from "next/link"; // 站內連結
import { APP_PATH, NAV_LINKS, SETTINGS_PATH } from "./brand"; // 面試頁網址與導覽連結
import Logo from "./logo"; // 品牌標誌

// [注意] 頁首：貼在視窗上方（sticky），背景半透明加模糊，捲動時內容會從後面滑過
// [注意] 手機寬度下導覽連結會收起來（避免擠不下），只留標誌與主要按鈕；導覽內容在頁尾仍可使用
export default function SiteHeader() { // 頁首元件
  return ( // 開始畫面
    <header className="site-header">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-6">
        <Logo />
        {/* 導覽列：小螢幕隱藏，sm 以上顯示 */}
        <nav aria-label="主要導覽" className="hidden items-center gap-8 sm:flex">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="nav-link">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-5">
          {/* 設定：輸入自己的 OpenAI API Key */}
          <Link href={SETTINGS_PATH} className="nav-link">
            設定
          </Link>
          {/* 主要行動按鈕：高度縮小一點以配合頁首 */}
          <Link href={APP_PATH} className="btn btn--primary btn--sm">
            開始使用
          </Link>
        </div>
      </div>
    </header>
  );
}
