import Link from "next/link"; // 站內連結
import { APP_PATH, SETTINGS_PATH, BRAND_NAME, BRAND_TAGLINE, COPYRIGHT_YEAR, NAV_LINKS } from "./brand"; // 品牌資訊與連結
import Logo from "./logo"; // 品牌標誌

// [注意] 頁尾：品牌簡介、導覽連結與免責說明；年份用固定常數
export default function SiteFooter() { // 頁尾元件
  return ( // 開始畫面
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
        {/* 品牌簡介 */}
        <div className="flex flex-col gap-4">
          <Logo />
          <p className="max-w-xs text-sm leading-7 text-muted">
            {BRAND_TAGLINE}：貼上職缺描述，和 AI 面試官實際對練，拿到評分與每一題更好的回答方式。
          </p>
        </div>
        {/* 產品連結 */}
        <nav aria-label="頁尾導覽" className="flex flex-col gap-3">
          <p className="eyebrow">產品</p>
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="nav-link">
              {link.label}
            </Link>
          ))}
          <Link href={APP_PATH} className="nav-link">
            開始模擬面試
          </Link>
          <Link href={SETTINGS_PATH} className="nav-link">
            設定 API Key
          </Link>
        </nav>
        {/* 使用須知 */}
        <div className="flex flex-col gap-3">
          <p className="eyebrow">使用須知</p>
          <p className="text-sm leading-7 text-muted">
            評分與建議由 AI 產生，僅供練習參考，不代表真實面試結果。本服務為自備金鑰：費用由你自己的 OpenAI 帳號支付，你輸入的內容會經由我們的伺服器傳送給 OpenAI 處理。
          </p>
        </div>
      </div>
      {/* 最底列：版權 */}
      <div className="border-t border-line">
        <p className="mx-auto w-full max-w-6xl px-6 py-6 text-xs text-muted">
          © {COPYRIGHT_YEAR} {BRAND_NAME}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
