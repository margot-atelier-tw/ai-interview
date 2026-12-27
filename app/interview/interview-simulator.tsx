"use client"; // 宣告這是「客戶端元件」：需要 useState、事件處理與瀏覽器 API，所以必須在瀏覽器執行

import Link from "next/link"; // 站內連結（導向設定頁）
import { useState } from "react"; // React 的狀態 Hook：讓元件能記住「目前進行到哪裡」
import { useApiKey } from "@/lib/api-key-store"; // 讀取使用者存在瀏覽器的 OpenAI API key（BYOK）
import { // 引入前後端共用的常數與型別（定義在 lib/interview-shared.ts）
  API_KEY_HEADER, // 帶金鑰用的請求標頭名稱
  DEFAULT_QUESTIONS, // 預設題數
  MAX_ANSWER_LENGTH, // 回答長度上限
  MAX_JOB_DESCRIPTION_LENGTH, // 職缺描述長度上限
  MAX_QUESTIONS, // 題數上限
  MIN_ANSWER_LENGTH, // 回答長度下限
  MIN_JOB_DESCRIPTION_LENGTH, // 職缺描述長度下限
  MIN_QUESTIONS, // 題數下限
  type Evaluation, // 評分結果型別
  type InterviewResponse, // API 回應型別
  type Turn, // 一組問答型別
} from "@/lib/interview-shared"; // 共用檔案路徑

// [注意] BYOK：金鑰來自使用者在「設定」頁存進 localStorage 的值，每次呼叫 API 都放在標頭 x-openai-key 帶上；沒設定金鑰就不能開始
// [注意] 面試是無狀態的：每次都把「職缺描述 + 題數 + 已完成的問答」整包送給 /api/interview，由後端依 history 長度決定出下一題或評分
// [注意] 題目、評分與每題的建議回答全部以後端回傳為準；前端只負責顯示，不自己判斷「要不要評分」
// [注意] 發生錯誤（網路、限流、OpenAI 失敗）時不會清掉使用者已輸入的內容，可以直接再按一次送出

const QUESTION_OPTIONS = Array.from( // 產生下拉選單的題數選項：從下限到上限的連續整數
  { length: MAX_QUESTIONS - MIN_QUESTIONS + 1 }, // 選項的數量
  (_, index) => MIN_QUESTIONS + index, // 每個選項的值：下限 + 位置，例如 1、2、3…10
); // 結束 Array.from

async function callInterviewApi(apiKey: string, jobDescription: string, totalQuestions: number, history: Turn[]): Promise<InterviewResponse> { // 呼叫後端 API；apiKey 是使用者自己的金鑰；成功回傳解析後的結果，失敗丟出帶有錯誤訊息的 Error
  const response = await fetch("/api/interview", { // 對 /api/interview 發出請求
    method: "POST", // 送出資料用 POST
    headers: { "Content-Type": "application/json", [API_KEY_HEADER]: apiKey }, // 告知內容是 JSON，並把使用者的金鑰放在標頭（不放 body 或網址）
    body: JSON.stringify({ jobDescription, totalQuestions, history }), // 把三樣資料轉成 JSON 字串送出
    cache: "no-store", // 不使用任何快取，每次都真的送到伺服器
  }); // 結束 fetch
  const data = await response.json().catch(() => null); // 解析回應 JSON；格式錯誤時改成 null，不丟例外
  if (!response.ok) throw new Error(data?.error ?? "面試進行失敗，請稍後再試"); // 狀態碼不是 2xx：優先使用後端給的 error 訊息，沒有就用預設訊息
  return data as InterviewResponse; // 成功：回傳「下一題」或「最終評分」
} // 結束 callInterviewApi

function scoreLabel(score: number): string { // 依分數回傳一句文字評語（與 AI 給分的級距一致）
  if (score >= 90) return "非常出色"; // 90 以上
  if (score >= 70) return "表現良好"; // 70～89
  if (score >= 50) return "普通，還有進步空間"; // 50～69
  return "需要加強"; // 50 以下
} // 結束 scoreLabel

export default function InterviewSimulator() { // 面試模擬器的主元件
  const apiKey = useApiKey(); // 使用者的 OpenAI API key：undefined = 讀取中、null = 未設定、字串 = 已設定
  const [jobDescription, setJobDescription] = useState(""); // 使用者輸入的職缺描述
  const [totalQuestions, setTotalQuestions] = useState(DEFAULT_QUESTIONS); // 使用者選擇的題數；開始面試後就固定不變
  const [history, setHistory] = useState<Turn[]>([]); // 已完成的問答（題目 + 使用者的回答）
  const [currentQuestion, setCurrentQuestion] = useState<string | null>(null); // 目前等待回答的題目；null 代表還沒開始，或已經結束
  const [answer, setAnswer] = useState(""); // 使用者正在輸入的回答
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null); // 最終評分；null 代表還沒評分
  const [isLoading, setIsLoading] = useState(false); // 是否正在等後端回應（用來停用按鈕與顯示等待文字）
  const [errorMessage, setErrorMessage] = useState<string | null>(null); // 要顯示給使用者的錯誤訊息

  const hasStarted = currentQuestion !== null || evaluation !== null; // 面試是否已經開始（有題目，或已經出結果）
  const questionNumber = history.length + 1; // 目前是第幾題 = 已完成題數 + 1
  const isLastQuestion = questionNumber === totalQuestions; // 目前是不是最後一題（最後一題送出後會拿到評分）

  const jobLength = jobDescription.trim().length; // 職缺描述的字數（去掉前後空白）
  const isJobValid = jobLength >= MIN_JOB_DESCRIPTION_LENGTH && jobLength <= MAX_JOB_DESCRIPTION_LENGTH; // 字數是否在允許範圍
  const answerLength = answer.trim().length; // 回答的字數（去掉前後空白）
  const isAnswerValid = answerLength >= MIN_ANSWER_LENGTH && answerLength <= MAX_ANSWER_LENGTH; // 字數是否在允許範圍

  async function handleStart(event: React.SubmitEvent<HTMLFormElement>) { // 按下「開始面試」
    event.preventDefault(); // 阻止表單的預設行為（整頁重新載入）
    if (!apiKey) return; // 沒有金鑰就不送（按鈕本來就是停用的，這裡只是防呆）
    setIsLoading(true); // 進入等待狀態
    setErrorMessage(null); // 清掉上一次的錯誤
    try { // 呼叫 API 可能失敗，用 try 包起來
      const data = await callInterviewApi(apiKey, jobDescription.trim(), totalQuestions, []); // history 為空 → 後端會回第 1 題
      if (data.type === "question") setCurrentQuestion(data.question); // 收到題目就顯示出來（同時讓 hasStarted 變 true，畫面切換成面試中）
    } catch (error) { // 失敗
      setErrorMessage(error instanceof Error ? error.message : "面試進行失敗，請稍後再試"); // 顯示錯誤訊息；輸入的內容都還在，可以再按一次
    } finally { // 不論成功或失敗
      setIsLoading(false); // 結束等待狀態
    } // 結束 try/catch/finally
  } // 結束 handleStart

  async function handleAnswer(event: React.SubmitEvent<HTMLFormElement>) { // 按下「送出回答」
    event.preventDefault(); // 阻止表單的預設行為
    if (currentQuestion === null || !apiKey) return; // 沒有題目或沒有金鑰就什麼都不做（理論上不會發生，只是防呆）
    const nextHistory = [...history, { question: currentQuestion, answer: answer.trim() }]; // 把「這題 + 這次的回答」接在已完成的問答後面
    setIsLoading(true); // 進入等待狀態
    setErrorMessage(null); // 清掉上一次的錯誤
    try { // 呼叫 API 可能失敗
      const data = await callInterviewApi(apiKey, jobDescription.trim(), totalQuestions, nextHistory); // 把完整問答送給後端，換回「下一題」或「評分」
      setHistory(nextHistory); // 成功後才正式記下這組問答（失敗時不記，使用者可以重送）
      setAnswer(""); // 清空輸入框，準備回答下一題
      if (data.type === "question") { // 後端回的是下一題
        setCurrentQuestion(data.question); // 顯示下一題
      } else { // 後端回的是最終評分
        setCurrentQuestion(null); // 沒有題目了
        setEvaluation(data.evaluation); // 顯示評分
      } // 結束判斷
    } catch (error) { // 失敗
      setErrorMessage(error instanceof Error ? error.message : "面試進行失敗，請稍後再試"); // 顯示錯誤訊息；回答內容還在輸入框裡，可以再按一次
    } finally { // 不論成功或失敗
      setIsLoading(false); // 結束等待狀態
    } // 結束 try/catch/finally
  } // 結束 handleAnswer

  function handleRestart() { // 按下「重新開始新的面試」：把所有狀態還原成初始值
    setJobDescription(""); // 清空職缺描述
    setTotalQuestions(DEFAULT_QUESTIONS); // 題數回到預設
    setHistory([]); // 清空問答
    setCurrentQuestion(null); // 清空題目
    setAnswer(""); // 清空回答
    setEvaluation(null); // 清空評分
    setErrorMessage(null); // 清空錯誤
  } // 結束 handleRestart

  return ( // 開始畫面
    <div className="flex flex-col gap-8">
      {apiKey === null && ( // 確定沒設定金鑰：提示先去設定（讀取中的 undefined 不顯示，避免一閃而過）
        <div role="alert" className="card flex flex-col gap-3 border-accent">
          <p className="eyebrow">需要先設定</p>
          <p className="text-sm leading-7">本服務採自備金鑰模式，請先輸入你自己的 OpenAI API Key 才能開始面試。</p>
          <Link href="/settings" className="btn btn--primary btn--sm self-start">前往設定</Link>
        </div>
      )}
      {!hasStarted ? ( // 還沒開始：顯示「輸入職缺描述 + 選題數」的表單
        <form onSubmit={handleStart} className="card flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="job-description" className="text-sm font-medium">
              職缺描述
            </label>
            <textarea
              id="job-description"
              value={jobDescription} // 受控元件：輸入框的內容由 state 決定
              onChange={(event) => setJobDescription(event.target.value)} // 每次輸入就更新 state
              maxLength={MAX_JOB_DESCRIPTION_LENGTH} // 瀏覽器層級的長度上限
              rows={9}
              disabled={isLoading} // 等待回應時不能再改
              placeholder="貼上職缺的工作內容、資格要求等，例如：前端工程師，負責開發電商網站，需熟悉 React、TypeScript，能與設計師及後端協作…"
              className="field field--textarea"
            />
            <span className="text-sm tabular-nums text-muted">
              {jobLength} / {MAX_JOB_DESCRIPTION_LENGTH}（至少 {MIN_JOB_DESCRIPTION_LENGTH} 字）
            </span>
          </div>
          <div className="flex items-end justify-between gap-4">
            {/* 題數下拉選單：使用者決定這場面試要問幾題 */}
            <div className="flex flex-col gap-2">
              <label htmlFor="total-questions" className="text-sm font-medium">
                面試題數
              </label>
              <select
                id="total-questions"
                value={totalQuestions} // 受控元件：目前選的題數
                onChange={(event) => setTotalQuestions(Number(event.target.value))} // 下拉選單的值是字串，轉回數字再存
                disabled={isLoading} // 等待回應時不能再改
                className="field w-28 cursor-pointer"
              >
                {QUESTION_OPTIONS.map((count) => (
                  <option key={count} value={count}>
                    {count} 題
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" disabled={isLoading || !isJobValid || !apiKey} className="btn btn--primary">
              {isLoading ? "面試官準備中…" : "開始面試"}
            </button>
          </div>
        </form>
      ) : ( // 已開始：把職缺描述收成可展開的區塊，節省版面
        <details className="card group">
          <summary className="cursor-pointer text-sm font-medium">查看應徵的職缺描述（共 {totalQuestions} 題）</summary>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-muted">{jobDescription.trim()}</p>
        </details>
      )}

      {history.length > 0 && ( // 有已完成的問答：逐題列出
        <ol className="flex flex-col gap-4" aria-label="已完成的問答">
          {history.map((turn, index) => {
            const guide = evaluation?.answerGuides[index]; // 這一題的建議回答；評分還沒出來時是 undefined，所以不會顯示
            return (
              <li key={index} className="card flex flex-col gap-3">
                <p className="eyebrow">第 {index + 1} 題</p>
                <p className="font-serif text-lg font-semibold leading-8">{turn.question}</p>
                {/* 使用者當時的回答 */}
                <p className="whitespace-pre-wrap border-l-2 border-line pl-4 text-sm leading-7 text-muted">
                  {turn.answer}
                </p>
                {guide && ( // 評分出來後，在每一題底下顯示「更好的回答方式」
                  <div className="flex flex-col gap-3 rounded-xl bg-accent-soft p-4">
                    <p className="eyebrow">建議的回答方式</p>
                    <p className="text-sm leading-7">
                      <strong className="font-semibold">回答思路：</strong>
                      {guide.approach}
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-7">{guide.betterAnswer}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {currentQuestion !== null && ( // 有等待回答的題目：顯示題目與回答框
        <form onSubmit={handleAnswer} className="card fade-up flex flex-col gap-5">
          <div className="flex flex-col gap-3">
            <p className="eyebrow">
              第 {questionNumber} 題 / 共 {totalQuestions} 題
            </p>
            <p className="font-serif text-2xl font-semibold leading-9">{currentQuestion}</p>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="answer" className="text-sm font-medium">
              你的回答
            </label>
            <textarea
              id="answer"
              value={answer} // 受控元件
              onChange={(event) => setAnswer(event.target.value)} // 每次輸入就更新 state
              maxLength={MAX_ANSWER_LENGTH}
              rows={6}
              disabled={isLoading}
              placeholder="像在真實面試中一樣回答，可以舉例說明你的經驗與做法…"
              className="field field--textarea"
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm tabular-nums text-muted">
              {answerLength} / {MAX_ANSWER_LENGTH}（至少 {MIN_ANSWER_LENGTH} 字）
            </span>
            <button type="submit" disabled={isLoading || !isAnswerValid || !apiKey} className="btn btn--primary">
              {isLoading ? (isLastQuestion ? "面試官評分中…" : "面試官思考中…") : isLastQuestion ? "送出並看評分" : "送出回答"}
            </button>
          </div>
        </form>
      )}

      {/* 狀態區：等待提示與錯誤訊息；aria-live 讓螢幕閱讀器在內容變化時會唸出來 */}
      <div role="status" aria-live="polite">
        {isLoading && hasStarted && (
          <p className="text-center text-sm text-muted">{isLastQuestion ? "面試官正在評分並整理每題的建議，請稍候…" : "面試官正在準備下一題…"}</p>
        )}
        {errorMessage && (
          <p role="alert" className="text-danger">
            {errorMessage}{" "}
            {/* 金鑰相關的錯誤，直接給前往設定的連結 */}
            {errorMessage.includes("API Key") && (
              <Link href="/settings" className="underline underline-offset-4">前往設定</Link>
            )}
          </p>
        )}
      </div>

      {evaluation && ( // 有評分結果：顯示分數、總評、優點與改進建議
        <article className="card fade-up flex flex-col gap-8 py-10" aria-label="面試評分">
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="eyebrow">面試評分</p>
            {/* 大分數；lining-nums 讓襯線字型的數字等高，tabular-nums 讓數字等寬 */}
            <p className="font-serif text-8xl font-semibold leading-none text-accent lining-nums tabular-nums">
              {evaluation.score}
            </p>
            <p className="text-sm text-muted">滿分 100・{scoreLabel(evaluation.score)}</p>
            <div aria-hidden="true" className="rule" />
          </div>
          <p className="leading-8">{evaluation.summary}</p>
          <div className="grid gap-6 sm:grid-cols-2">
            <section className="flex flex-col gap-3">
              <h2 className="font-serif text-xl font-semibold">優點</h2>
              <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-7 text-muted marker:text-accent">
                {evaluation.strengths.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="font-serif text-xl font-semibold">改進建議</h2>
              <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-7 text-muted marker:text-accent">
                {evaluation.improvements.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </section>
          </div>
          <p className="text-center text-sm text-muted">每一題的建議回答方式，已顯示在上方各題的回答下面。</p>
          <button type="button" onClick={handleRestart} className="btn btn--ghost self-center">
            重新開始新的面試
          </button>
        </article>
      )}
    </div>
  );
}
