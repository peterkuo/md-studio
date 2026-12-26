# md-studio 素材與授權

本專案之 Markdown 解析器、LaTeX 數學公式排版器、程式碼語法高亮器、匯出器、UI 樣式、多語系文案、範例筆記與圖示（由 `tools/icons.mjs` 程式繪製）皆為原創作品，零外部第三方執行期套件或 CDN 依賴。

起始範本工具來自本機 `webapp-kit`，保留原有 MIT 授權聲明。`TaiOne` 僅作個人筆名，商標已查核過，不再重複查核。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| `index.html`, `style.css`, `markdown.js`, `samples.js`, `export.js`, `app.js`, `locales.js`, `tools/icons.mjs` | TaiOne · MIT License | 允許修改、商用與再散布，須保留授權聲明 | `LICENSE`、`offline.html`（2026-12-26） |
| 範本共用腳本（`sw.js`, `site.js`, `download.js`, `versions.js`, `tools/*.mjs`） | TaiOne（webapp-kit）· MIT License | 允許修改、商用與再散布，須保留授權聲明 | `LICENSE`（2026-12-26） |
| 系統字型堆疊（`system-ui`, `Georgia`, `Cambria Math`, `ui-monospace`） | 作業系統內建 | 無內嵌字型檔，不涉及字型再散布 | `style.css`（2026-12-26） |

## 歷史版本

每次封存核對原版 `LICENSE`、第三方素材與再散布條件，保留原始署名及完整授權。封存自乾淨的單檔，為隔離偏好、限制連線與下載加入必要程式，未新增外部服務。歷史檔不載入統計，排除重大風險版時也要撤下檔案。

## 瀏覽統計（2026-12-26）

正式站（`https://peterkuo.github.io/md-studio/`）以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽。未散布第三方統計程式。固定路徑 `/md-studio/` 與固定標題 `md-studio`，排除網址參數、筆記內容、操作與輸入。服務會處理 IP 與瀏覽器資訊以辨識工作階段，見 [隱私說明](https://www.goatcounter.com/help/privacy) 和 [使用條款](https://www.goatcounter.com/help/terms)。本機預覽、離線啟動與下載版均不啟用。
