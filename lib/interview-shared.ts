// [注意] 前後端共用的常數與型別，放在獨立檔案是因為前端元件也會引入，不能放進含伺服器程式碼的 lib/interview.ts
// [注意] 面試題數由使用者在開始前選擇，每次請求都帶 totalQuestions；要不要出下一題或評分，由「伺服器」依 history 長度與 totalQuestions 判斷，不是由 AI 或前端決定
export const MIN_QUESTIONS = 1; // 最少 1 題
export const MAX_QUESTIONS = 10; // 最多 10 題：題數越多，最後評分要輸出的內容越長、花費越高，也容易逾時
export const DEFAULT_QUESTIONS = 3; // 預設 3 題

export const MIN_JOB_DESCRIPTION_LENGTH = 20; // 職缺描述至少 20 字，太短面試官沒有足夠資訊出題
export const MAX_JOB_DESCRIPTION_LENGTH = 3000; // 職缺描述最多 3000 字，控制 OpenAI 費用
export const MIN_ANSWER_LENGTH = 5; // 回答至少 5 字，避免空白或一個字帶過
export const MAX_ANSWER_LENGTH = 2000; // 回答最多 2000 字，控制 OpenAI 費用
export const MAX_QUESTION_LENGTH = 500; // 題目最長 500 字（題目由伺服器產生，這裡是防止前端送來超長的假題目）

export type Turn = { question: string; answer: string }; // 一組「問題 + 應徵者的回答」

export type AnswerGuide = { // 針對「某一題」的建議回答方式
  approach: string; // 回答思路：這題該怎麼組織回答（例如用 STAR 結構、先講結論再舉例）
  betterAnswer: string; // 範例回答：以應徵者原本的內容為基礎補強；缺少的細節用【】標示讓應徵者自行填入
};

export type Evaluation = { // 面試官最後給的評分與建議
  score: number; // 0～100 的整數
  summary: string; // 總評
  strengths: string[]; // 優點
  improvements: string[]; // 改進建議
  answerGuides: AnswerGuide[]; // 每一題的建議回答方式；順序與題目相同，數量一定等於題數
};

export type InterviewResponse = // /api/interview 的回應：下一題，或最終評分
  | { type: "question"; question: string; questionNumber: number }
  | { type: "evaluation"; evaluation: Evaluation };

// ---------- BYOK（自備金鑰）相關：前後端共用 ----------
export const API_KEY_HEADER = "x-openai-key"; // 前端把使用者的 OpenAI API key 放在這個請求標頭送給後端（放標頭而不是 body 或網址，避免被存進網址紀錄或 log）
export const API_KEY_STORAGE_KEY = "rehearse:openai-api-key"; // 瀏覽器 localStorage 裡存放金鑰的名稱
export const API_KEY_PATTERN = /^sk-[A-Za-z0-9_-]{16,300}$/; // OpenAI 金鑰的基本格式：sk- 開頭，後面是英數、底線、減號（含 sk-proj- 新格式）；只做格式檢查，真偽由 OpenAI 判定
