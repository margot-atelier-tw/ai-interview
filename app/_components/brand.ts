// [注意] 品牌名稱與導覽連結集中在這裡，header、footer、頁面標題共用，改名字只要改這一個檔案
export const BRAND_NAME = "Rehearse"; // 產品英文名稱（排練的意思）
export const BRAND_TAGLINE = "AI 面試排練"; // 產品中文副標

export const COPYRIGHT_YEAR = 2026; // 版權年份；刻意寫死：Cache Components 下頁尾若用 new Date() 取當年，預渲染時會報「不穩定的值」錯誤

export const APP_PATH = "/interview"; // 面試功能所在的網址；所有「開始使用」按鈕都指向這裡

export const SETTINGS_PATH = "/settings"; // 設定頁（使用者輸入自己的 OpenAI API Key）

export const NAV_LINKS = [ // 頁首與頁尾共用的導覽連結（都指向首頁的區塊，所以前面帶 "/"，在別的頁面點也能回到首頁對應位置）
  { label: "功能特色", href: "/#features" }, // 功能介紹區
  { label: "使用流程", href: "/#how" }, // 流程說明區
  { label: "常見問題", href: "/#faq" }, // 常見問題區
]; // 結束 NAV_LINKS
