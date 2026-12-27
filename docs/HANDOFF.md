# md-studio 交接紀錄

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**
>
> 本專案遵循「新 App 首發 GH 單線解耦」規範，本對話僅完成實作、驗證、本機 Git 首次提交、多語目錄名稱、Local 清單登記與鎖釋放，未執行 `gh repo create`、未推送 GitHub、未修改 `webApps` 公開清單。

## 目標與使用情境

- **公投榜編號**：Top 100 #057（生產力與商業辦公）
- **對標產品**：Typora / Bear / Obsidian
- **80/20 純淨核心**：左寫右即時預覽、支援數學公式與程式碼語法高亮、一鍵匯出獨立 HTML / 列印排版 PDF / 原始 `.md`，並附多筆記管理、`.md/.txt` 匯入與一鍵 JSON 備份還原。
- **裝置優先級**：偏電腦與實體鍵盤長時寫作（桌機 `1280×800` 雙欄並排＋可拖曳分隔線＋同步捲動），並完整支援手機 `390×844` RWD（編輯／預覽分頁切換、`≥ 44px` 主按鈕、安全區留白）與 iOS/Android PWA 加入主畫面。
- **地區分層**：(C) 類可泛化全球工具，不加 `data-region`。
- **分享歸類（R053）**：純個人即時寫作工具，分享按鈕收進「？」說明頁頂端顯眼處，不增加主頁按鈕且不洩漏筆記內容。

## 預覽編號與 Beta 標記

- **版號**：`v001`（`version.js` 為 `const RELEASE = 'v001';`），頁首低調顯示 **`v001 · Beta by TaiOne`**（純文字不可點擊）。
- **Beta 範圍**：完整繁中（`zh-TW`）與英文（`en`）雙語 UI，其餘 16 語系 UI 保留至 Beta 轉正式版（GA）前搭配 5 角色黑盒假人驗貨補齊。
- **離線單檔**：`offline.html` 已透過 `node tools/prepare-preview.mjs` 建置完成並與原始碼同步。

## 檔案分工與資料保存

- `index.html` / `style.css` — 編輯器介面、無印紙感淺色／夜間深色主題、數學排版與語法高亮樣式、PDF 專用 `@media print` 樣式、Top Layer `#toast` Undo 通知。
- `markdown.js` — 純前端零依賴 Markdown + GFM + Callouts + 程式碼語法高亮（JS/TS、Python、HTML/XML、CSS、JSON、SQL、Bash、Go、Rust、C/C++/Java、YAML、MD）+ LaTeX 數學公式 AST 渲染器（嚴格跳脫 HTML 與過濾危險 URL）。
- `samples.js` — 中英雙語開箱範例筆記、`localStorage`（`md-studio.state.v1`、`schemaVersion: 1`）安全讀寫與 JSON 備份驗證。
- `export.js` — 獨立 `.html` 匯出（含內嵌樣式與 CSP）、PDF 列印觸發、`.md` 下載、剪貼簿複製與降級、JSON 備份輸出。
- `app.js` — 控制器、即時渲染與字數統計、核取方塊雙向同步、同步捲動、拖曳分欄、多筆記 CRUD（刪除 4.5s Undo）、快捷鍵、全域錯誤逃生提示、`window.__mdCanApplyUpdate()` 更新保護。
- `locales.js` — `en` 與 `zh-TW` 完整介面翻譯（含語言優先順序回退）。
- `site.js` / `download.js` / `versions.js` / `sw.js` — 瀏覽器自動查版與安裝版手動更新快取隔離、GoatCounter（`/md-studio/`）、`Ctrl/⌘+S` 離線單檔、`history/index.json` 按需載入。
- `tools/directory-names.json` — 已填妥 18 語系公開目錄名稱並通過驗證。
- `tools/history.mjs` — 已調整為在 `#helpDialog footer` 插入歷史下載連結，並對靜態標記（排除 `<script>`/`<style>` 與精確 `#feedback`/`#moreApps` 連結）檢查未授權 `href`/`src`。

## 待 GH 發布員接手資訊（單線建倉）

- **GitHub 擁有者／儲存庫／分支**：`peterkuo/md-studio`（公開 Public，分支 `main`，Pages 來源 `main` 根目錄）
- **正式網址**：`https://peterkuo.github.io/md-studio/`
- **統計端點**：GoatCounter `https://taione.goatcounter.com/count`，固定路徑 `/md-studio/`、標題 `md-studio`（已於 `site.js` 實作並通過模擬驗證）
- **建議英文 About**：`Calm, zero-upload dual-pane Markdown editor with live preview, math formulas, syntax highlighting, and HTML/PDF/MD export.`
- **公開目錄名稱**：`tools/directory-names.json`（18 語系皆已填妥通過 `validateDirectoryNames`）
- **公開清單標記**：建議加入低調 `Beta` 標籤，不加 `data-region`。

## 驗收結果（本機）

- `node --check *.js`：全部零語法錯誤。
- `node --test tools/verify.mjs`：13/13 通過（含雙語翻譯、18 語目錄名稱、離線單檔與授權、SW 快取清單、預覽放行、無重複 id、無寫死根路徑、GoatCounter 隔離、Markdown XSS/公式/高亮/待辦切換）。
- `node tools/stability-lint.mjs md-studio --strict`（於 `webapp-kit`）：0 error(s), 0 warn(s)。
- `node tools/stability-smoke.mjs md-studio`（於 `webapp-kit`）：5/5 gates 通過（clean-load、corrupt-storage、desktop/mobile-portrait/mobile-landscape overflow、offline-mode、rapid-clicks）。
- Playwright（Edge headless）E2E：全部通過（0 `console.error` / `pageerror` / 失敗請求）；驗證項目涵蓋桌面 `1280×800` 與手機 `390×844` 無水平溢位、主按鈕 Hit-Test 與觸控尺寸、`v001 · Beta by TaiOne` 純文字不可點擊、數學公式與程式碼語法高亮渲染、核取方塊雙向同步、工具列插入與重整保存、多筆記 CRUD（新增／改名／刪除 `#notesUndoBar` 復原，修正 `showModal()` 使外部 popover inert 的問題）、匯出 HTML/MD/JSON 備份、中英雙語切換與 `feedback` 連結語系、深色主題／書卷明體、RTL 無溢位，以及 `file://offline.html` 直開驗證。
- **視覺檢查**：已檢視桌面 `1280×800`（繁中淺色）與手機 `390×844`（繁中預覽）渲染截圖，版面無擁擠、無截字、無溢位。
- **未實測（待發布後／實機補測）**：iPhone/iPad Safari 主畫面獨立安裝與頂端動態島實機視覺、Android Chrome 安裝與列印 PDF 實機體驗、線上 GoatCounter 入帳、Pages 正式部署與兩份清單線上對齊、Beta→GA 前之 5 角色黑盒假人驗貨。

## 本機預覽、測試與清單指令

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

- **Local 測試清單**：已於 `webapp-kit` 執行 `node tools/catalog.mjs --add md-studio "MD 雙欄編輯器"` 與 `--refresh` 登記完成。
- **GitHub 公開清單**：待 GH 發布員建倉、推送與 Pages 驗收後投遞 `directory-queue`。

## 已知限制與下一步

- **數學排版範圍**：純前端 LaTeX 渲染涵蓋常見語法（分數、二項式、根號、求和／積分／極限、希臘字母、上下標、矩陣、`cases`、黑板粗體、重音符號）；極罕見套件巨集會以原指令安全顯示，不崩潰、不依賴 KaTeX/MathJax CDN。
- **PDF 匯出**：採瀏覽器原生 `window.print()` 搭配乾淨預覽列印樣式，零外部渲染引擎負擔，使用者於列印對話框選擇「另存為 PDF」即可。
- **下一步**：交由 GH 發布員單線建立 `peterkuo/md-studio`、推送 `main`、啟用 Pages、線上驗收並投遞 `directory-queue`；日後若規劃移除 `Beta` 轉正，須補齊其餘 16 語系 UI 並通過 Persona QA。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T17:28:46.912Z
- **GitHub 儲存庫**：https://github.com/peterkuo/md-studio（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/md-studio/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs md-studio --sync --queue` 投遞至 `webApps` 待合批收錄。

## Wave 2 P0/P1 修繕（v002 · Beta，2026-12-27）
- **修復手機 390px 嚴重垂直破版**：`.shell` 原以固定 4 列 `grid-template-rows: auto auto minmax(0, 1fr) auto` 排佈，手機 `.mode-switch` 顯示後變成 5 個子節點，導致 `.toolbar` 誤佔 `1fr` 產生 300px 空白並壓扁 `#editor` 僅剩 2 行；改用 `display: flex; flex-direction: column;` 搭配 `.workspace { flex: 1 1 0; min-height: 0; }`，實測手機 `toolbarRect={top:124, h:53}`、`editorRect={top:177, h:638}`。
- **工具列與觸控尺寸**：手機 `.toolbar` 明確啟用橫向捲動且 `.tb-btn`／`.mode-switch button` 全擴至 `≥44×44px`（`smallCount=0`）。
- **補齊 R105 與移除原生對話框（R099）**：`style.css` 新增全域 `[hidden] { display: none !important; }`；`app.js` 還原 JSON 備份 `confirm()` 改為自訂 `<dialog id="confirmDialog">`；`#helpDialog` 移至 `<dialog>` 首位（R168）。
- **驗收**：更新 `tools/verify.mjs` 支援已封存歷史版本檢驗（修正原 `rows.length === 0` 寫死斷言），`verify.mjs` 13/13、`stability-lint` 0 error / 0 warn、`stability-smoke` 8/8 gates；已封存 `history/v001.html`。
