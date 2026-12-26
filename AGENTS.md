# md-studio 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes md-studio`，核對收件匣和適用範圍。無可靠基準時重讀完整原文。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。討論定案、出現隱性技術取捨、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄重點並定期壓縮；使用者說「`收尾`」時依共用庫標準收尾 SOP 一次完成交接、知識更新、未提交盤點、釋鎖與共通規範建議。新偏好依共用流程維護，不在多個專案重複改寫。
- 只有本產品負責窗口可依授權改本產品。直接討論、指定文件化、疑慮、取捨與回顧依共用庫的私人工作紀錄規範辦理。先累積的事項待確認後才施工。跨案問題回報，不代改其他 App。
- App 交付內容修改後先核對 origin/main，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置單檔，再跑 `node --test tools/verify.mjs` 及共用庫 `stability-lint.mjs`、`stability-smoke.mjs`，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。
- 明確同意 Git 與 GH 後才依共用流程存檔並發布。新 App 首發採「GH 單線發布解耦」：個別開發對話完成驗收、乾淨本機 `git commit`、填妥 `tools/directory-names.json` 與 `docs/HANDOFF.md`（標註待 GH 發布）、登記 Local `catalog.mjs` 並釋放鎖，統一由常駐窗口「GH 發布員」單線建倉、啟用 Pages 與投遞 `directory-queue`。

## 新舊 App 交付重點

- 版號用小寫 `v` 加至少三位十進位整數（`version.js` 為純 `v001`），頁首顯示低調的 `v001 · Beta by TaiOne`（純文字不可點擊）。
- 從瀏覽器及公開清單開啟工具自動查版，從工具自己的主畫面或獨立安裝圖示啟動則只在問號按「檢查更新並安裝」才更新。快取隔離，失敗保留原版，使用中不中斷（`window.__mdCanApplyUpdate()`），下載 HTML 固定版本。
- 保留「？」歷史版本（按需讀取 `history/index.json`）。`tools/history.mjs` 已調整為在 `#helpDialog footer` 插入歷史下載連結，並對靜態標記（排除 `<script>`／`<style>` 及精確 `#feedback`／`#moreApps` 連結）檢查無未授權 `href`/`src`。
- 公開收錄前已填妥 `tools/directory-names.json` 全部 18 語系當地名稱。

## 本專案特有需求與已確認例外

- **產品定位**：雙欄 Markdown 編輯器 MD Studio（Top 100 公投榜 #057），對標 Typora / Bear / Obsidian，採 80/20 純淨核心：左寫右即時預覽、純前端零依賴 LaTeX 數學公式渲染、純前端程式碼語法高亮、一鍵匯出獨立 HTML / 列印排版 PDF / 原始 `.md`、多筆記管理（搜尋、改名、副本、刪除 4.5 秒 Undo）與一鍵 JSON 備份還原。
- **零外部 CDN / 零後端**：所有解析、高亮、公式排版與匯出均為純前端實作，無 40MB+ AI 模型、無 FFmpeg.wasm、無需 COOP/COEP 標頭，相容 iOS Safari 與 `file://offline.html`。
- **Beta 語系範圍**：`v001 · Beta` 依使用者授權與 `publishing.md` Beta 條款，先行提供完整繁體中文（`zh-TW`）與英文（`en`）雙語 UI，其餘 16 語系 UI 保留至 Beta 轉正式版（GA）前通過 5 角色黑盒假人驗貨時一次補齊；`tools/directory-names.json` 18 語系名稱已備妥。
- **分享歸類（R053）**：屬純個人寫作工具，分享按鈕置於「？」說明頁頂端顯眼處（僅分享網址與工具簡介，絕不夾帶任何私人筆記內容），維持主頁頂列 80/20 極簡（僅「筆記」「匯出」「？」三鍵）。
- **地區分層**：(C) 類可泛化全球工具，不加硬地區 `data-region` 標記。
