# md-studio 專案知識庫

> 最後壓縮日期：2026-12-26
> 本檔為 `md-studio` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 提供像 Typora / Bear / Obsidian 般安靜順手的雙欄 Markdown 寫作體驗，但免付費買斷、免訂閱同步、免帳號登入，左寫右即時預覽、內建數學公式／程式碼高亮，並能一鍵匯出 HTML / PDF / MD。

### 🏛️ 不可動憲法原則
- 100% 純前端靜態網頁（零後端、零上傳、零外部 CDN、3 秒即開），`offline.html` 斷網可獨立運作。
- 嚴防 iOS Safari 記憶體與相容性坑（無大型 AI 模型、無需 COOP/COEP 的 FFmpeg.wasm）。
- 多筆記資料型工具必備一鍵 JSON 備份還原與 PWA 加入主畫面引導。
- 遵守 80/20 頂列克制：主頁頂列僅留「筆記」「匯出」「？」，分享按鈕收進「？」頂端（R053）。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-26`（Top 100 #057）：「左寫右預覽、支援數學公式/程式碼高亮與匯出 HTML/PDF/MD」

## 💡 第二層：給人看的技術真相與決策依據

- `2026-12-26`｜數學公式與語法高亮皆為純 JS/CSS 零依賴實作｜不引入 KaTeX/MathJax/Highlight.js CDN，確保數年後外部 CDN 失效或 `file://` 離線單檔仍 100% 可用，代價是極冷門 LaTeX 巨集會保留原文顯示。｜未來若需完整 TeX 套件相容，可評估將精簡版字型與引擎離線內嵌（注意檔案體積對 `offline.html` 與行動記憶體影響）。
- `2026-12-26`｜PDF 匯出採用原生列印 CSS（`window.print()`）｜免載入數 MB 的 PDF/Canvas 套件且保留可選取文字與向量數學排版，iOS/Android/桌面皆支援「另存為 PDF」。
- `2026-12-26`｜`tools/history.mjs` 靜態檢查範圍調整｜`markdown.js` 內部會拼出 `<a href=...>` / `<img src=...>` 動態字串，原範本對整份 `offline.html` 掃描 `href=` 會誤報；已改為僅檢查靜態 HTML 標記（排除 `<script>`/`<style>` 及精確 `#feedback`/`#moreApps` 連結），網路與追蹤 API 關鍵字仍掃描整份檔案，同時修正 `#helpDialog footer` 選擇器。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-26`｜Beta `v001` 採繁中＋英文雙語 UI，目錄名稱補齊 18 語系｜符合使用者授權與 `publishing.md` Beta 條款，轉正式版前再補齊其餘 16 語系 UI 並跑 Persona QA。
- `2026-12-26`｜`version.js` 維持純 `v001`，頁首另加 `· Beta` 與獨立 `by TaiOne`｜兼顧版號機器解析（`sw.js`、`verify.mjs`、`history.mjs`）與 R042／Beta 視覺規定。
- `2026-12-26`｜GH 發布解耦｜本機驗收提交並登記 Local 清單、釋放鎖後交由 GH 發布員單線建倉。

### 踩坑與解法
- `2026-12-26`｜範本 `history.mjs` 內建 `localStorage` 字串檢查會掃到翻譯文案與註解裡的 `localStorage` 字眼｜將面向使用者的文案改寫為自然用語「local storage / 本機儲存空間」，避免誤報並提升可讀性。
- `2026-12-26`｜`#notesDialog` 置於 `#helpDialog` 前面時，`document.querySelector('dialog footer')` 會抓錯對話框｜明確指定 `#helpDialog footer, dialog footer`。
- `2026-12-26`｜HTML `showModal()` 會將對話框外所有元素（含 `popover="manual"` 的 `#toast`）標記為 `inert`，導致內含按鈕無法點擊｜在 `#notesDialog` 內增設原生 `#notesUndoBar` 復原按鈕（`[promote:global]`：互動式 Undo 應置於現行 modal 內，純視覺 Toast 才放外部 Top Layer popover）。

### 🚫 故意不做／已否決方案
- `2026-12-26`｜不引入雲端同步、帳號系統或外部 CDN 套件（KaTeX/Prism/html2pdf）｜維持零上傳隱私、零依賴與極小單檔體積。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
