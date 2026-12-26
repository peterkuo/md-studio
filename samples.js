'use strict';

// Starter notes & safe browser storage persistence (schemaVersion = 1).
const MDStorage = (() => {
  const STORAGE_KEY = 'md-studio.state.v1';
  const SCHEMA_VERSION = 1;

  function makeId() {
    return 'n-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function starterNotes(lang) {
    const now = Date.now();
    if (lang === 'zh-TW') {
      return [
        {
          id: 'sample-welcome-tw',
          title: '歡迎使用 MD 雙欄編輯器',
          updatedAt: now,
          content: `# 歡迎使用 MD 雙欄編輯器

安靜、純前端、零上傳的 **雙欄 Markdown 寫作空間**。左側撰寫、右側即時預覽，所有內容只保存在你的瀏覽器本機，斷網也能完整使用。

> [!TIP]
> 點選右上角 **匯出** 即可另存為獨立 **HTML 網頁**、乾淨排版的 **PDF** 或原始 **.md** 檔案。

## 可互動待辦清單

直接點擊右側的方框，就能同步修改左側 Markdown 原文：

- [x] 左寫右預覽，電腦可拖曳分隔線調整欄寬
- [x] 內建 LaTeX 數學公式與程式碼語法高亮
- [ ] 試著在下方新增一段屬於你的筆記

## 數學公式

行內公式像是質能互換 $E = mc^2$、畢氏定理 $a^2 + b^2 = c^2$，或是 ==二次公式==：

$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$

也支援求和、積分與矩陣：

$$\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}, \\qquad \\int_{a}^{b} f(x)\\,dx = F(b) - F(a)$$

$$A = \\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}$$

## 程式碼語法高亮

\`\`\`javascript
// 純前端語法高亮，零外部 CDN 依賴
function wordCount(text) {
  const clean = text.trim();
  return clean ? clean.split(/\\s+/).length : 0;
}

console.log(wordCount('Write calmly offline'));
\`\`\`

## 表格範例

| 功能 | 支援狀態 | 說明 |
| :--- | :---: | ---: |
| 匯出 HTML | 完整 | 內嵌樣式與公式 |
| 匯出 PDF | 完整 | 乾淨預覽列印版面 |
| JSON 備份 | 完整 | 匯出／還原全部筆記 |

> [!NOTE]
> 所有筆記預設僅存於此裝置。清除瀏覽器資料前，建議先使用「匯出 → 備份全部筆記（JSON）」。
`
        },
        {
          id: 'sample-quickref-tw',
          title: 'Markdown 速查筆記',
          updatedAt: now - 60000,
          content: `# Markdown 速查筆記

## 文字強調

- **粗體文字**（\`**粗體**\` 或 \`Ctrl/⌘ + B\`）
- *斜體文字*（\`*斜體*\` 或 \`Ctrl/⌘ + I\`）
- ~~刪除線~~（\`~~刪除~~\`）
- ==螢光標記==（\`==重點==\`）
- 行內程式碼：\`const ok = true;\`

## Python 範例

\`\`\`python
def fibonacci(n: int) -> list[int]:
    seq = [0, 1]
    for _ in range(2, n):
        seq.append(seq[-1] + seq[-2])
    return seq[:n]

print(fibonacci(8))
\`\`\`

## 分段函數公式

$$f(x) = \\begin{cases} x^2 & x \\ge 0 \\\\ -x & x < 0 \\end{cases}$$

---

需要另存離線 App？直接按 **Ctrl + S**（macOS 為 **⌘ + S**）即可。
`
        }
      ];
    }

    return [
      {
        id: 'sample-welcome-en',
        title: 'Welcome to MD Studio',
        updatedAt: now,
        content: `# Welcome to MD Studio

A calm, zero-upload **dual-pane Markdown studio**. Write on the left, read a crisp live preview on the right. Everything stays strictly inside your browser and works completely offline.

> [!TIP]
> Click **Export** in the top bar to save a standalone **HTML** page, a clean print-ready **PDF**, or raw **.md** source.

## Interactive Checklists

Click any checkbox in the preview to toggle its source line live:

- [x] Side-by-side live preview with a draggable split divider
- [x] Built-in LaTeX math and syntax-highlighted code blocks
- [ ] Try writing your own section below

## Math Formulas

Inline math works naturally, such as $E = mc^2$ or $a^2 + b^2 = c^2$. Here is the ==quadratic formula==:

$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$

Summations, integrals, and matrices are rendered locally with zero CDN dependencies:

$$\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}, \\qquad \\int_{a}^{b} f(x)\\,dx = F(b) - F(a)$$

$$A = \\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}$$

## Syntax Highlighting

\`\`\`javascript
// Zero-dependency tokenizer with one-click copy
function readMinutes(words, wpm = 220) {
  return Math.max(1, Math.round(words / wpm));
}

console.log(readMinutes(640)); // 3
\`\`\`

## Tables & Callouts

| Format | Offline | Notes |
| :--- | :---: | ---: |
| HTML | Yes | Self-contained styled page |
| PDF | Yes | Clean preview-only print CSS |
| JSON | Yes | Full backup & restore |

> [!NOTE]
> Notes remain strictly in this browser’s local storage. Export a JSON backup before clearing site data.
`
      },
      {
        id: 'sample-quickref-en',
        title: 'Quick Syntax Sheet',
        updatedAt: now - 60000,
        content: `# Quick Syntax Sheet

## Inline Formatting

- **Bold text** (\`**bold**\` or \`Ctrl/⌘ + B\`)
- *Italic text* (\`*italic*\` or \`Ctrl/⌘ + I\`)
- ~~Strikethrough~~ (\`~~strike~~\`)
- ==Highlight== (\`==highlight==\`)
- Inline code: \`const ready = true;\`

## Python Example

\`\`\`python
def fibonacci(n: int) -> list[int]:
    seq = [0, 1]
    for _ in range(2, n):
        seq.append(seq[-1] + seq[-2])
    return seq[:n]

print(fibonacci(8))
\`\`\`

## Piecewise Function

$$f(x) = \\begin{cases} x^2 & x \\ge 0 \\\\ -x & x < 0 \\end{cases}$$

---

Press **Ctrl + S** (or **⌘ + S**) anytime to save a portable offline copy of MD Studio itself.
`
      }
    ];
  }

  function defaultPrefs() {
    return {
      theme: 'system',
      font: 'sans',
      scrollSync: true,
      lineWrap: true,
      splitPct: 50
    };
  }

  function sanitizeNote(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 80) : makeId();
    const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 120) : 'Untitled';
    const content = typeof raw.content === 'string' ? raw.content : '';
    const updatedAt = Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now();
    return { id, title, content, updatedAt };
  }

  function sanitizePrefs(raw) {
    const base = defaultPrefs();
    if (!raw || typeof raw !== 'object') return base;
    if (['system', 'light', 'dark'].includes(raw.theme)) base.theme = raw.theme;
    if (['sans', 'serif'].includes(raw.font)) base.font = raw.font;
    if (typeof raw.scrollSync === 'boolean') base.scrollSync = raw.scrollSync;
    if (typeof raw.lineWrap === 'boolean') base.lineWrap = raw.lineWrap;
    if (Number.isFinite(raw.splitPct)) base.splitPct = Math.max(25, Math.min(75, Math.round(raw.splitPct)));
    return base;
  }

  function loadState(lang) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.notes)) {
          const notes = parsed.notes.map(sanitizeNote).filter(Boolean);
          if (notes.length > 0) {
            const activeId = notes.some(n => n.id === parsed.activeId) ? parsed.activeId : notes[0].id;
            return {
              schemaVersion: SCHEMA_VERSION,
              notes,
              activeId,
              prefs: sanitizePrefs(parsed.prefs)
            };
          }
        }
      }
    } catch {
      // Corrupt JSON or blocked storage gracefully falls back to clean starter state.
    }
    const notes = starterNotes(lang);
    return {
      schemaVersion: SCHEMA_VERSION,
      notes,
      activeId: notes[0].id,
      prefs: defaultPrefs()
    };
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        notes: state.notes,
        activeId: state.activeId,
        prefs: state.prefs
      }));
      return true;
    } catch {
      return false;
    }
  }

  function exportBackupPayload(state) {
    return JSON.stringify({
      app: 'md-studio',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      activeId: state.activeId,
      prefs: state.prefs,
      notes: state.notes
    }, null, 2);
  }

  function parseBackupPayload(text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw Error('Invalid backup JSON');
    }
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.notes)) {
      throw Error('Invalid backup structure');
    }
    const notes = parsed.notes.map(sanitizeNote).filter(Boolean);
    if (!notes.length) throw Error('Backup contains no notes');
    return {
      notes,
      prefs: parsed.prefs ? sanitizePrefs(parsed.prefs) : null
    };
  }

  return {
    STORAGE_KEY,
    SCHEMA_VERSION,
    makeId,
    starterNotes,
    defaultPrefs,
    sanitizeNote,
    loadState,
    saveState,
    exportBackupPayload,
    parseBackupPayload
  };
})();
