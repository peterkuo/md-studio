'use strict';

// Export helpers: standalone HTML, clean print PDF, Markdown download, copy & JSON backup.
const MDExport = (() => {
  function safeFileName(title, ext) {
    const base = String(title ?? 'document')
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 64) || 'document';
    return `${base}.${ext}`;
  }

  function triggerDownload(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const EXPORT_CSS = `
:root{color-scheme:light;--bg:#faf9f5;--ink:#222624;--soft:#59605b;--accent:#2f5b4a;--line:#ddd8cc;--code:#f2efe7}
*{box-sizing:border-box}
body{margin:0;padding:clamp(24px,5vw,56px) clamp(16px,4vw,32px);background:var(--bg);color:var(--ink);font:16px/1.75 system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif}
article{max-width:46rem;margin:0 auto;overflow-wrap:anywhere}
article.serif{font-family:Georgia,"Noto Serif TC","Songti TC",serif}
h1,h2,h3,h4,h5,h6{line-height:1.3;margin:1.6em 0 .6em;font-weight:700;color:#1b201d}
h1{font-size:2em;margin-top:0;border-bottom:1px solid var(--line);padding-bottom:.3em}
h2{font-size:1.45em;border-bottom:1px solid var(--line);padding-bottom:.2em}
h3{font-size:1.2em}
p,ul,ol,blockquote,table,pre,.md-math-block,.md-callout{margin:0 0 1em}
ul,ol{padding-inline-start:1.5em}
li{margin:.25em 0}
.md-task-item{list-style:none;margin-inline-start:-1.25em}
.md-task-item label{display:flex;gap:.5em;align-items:baseline}
.md-task-item.is-done span{text-decoration:line-through;color:var(--soft)}
a{color:var(--accent)}
code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.9em;background:var(--code);padding:.15em .35em;border-radius:4px}
.md-code-block{margin:0 0 1.1em;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:var(--code);break-inside:avoid}
.code-head{display:flex;justify-content:space-between;padding:5px 12px;border-bottom:1px solid var(--line);font:12px/1.4 ui-monospace,monospace;color:var(--soft);text-transform:uppercase;letter-spacing:.04em}
.md-code-block pre{margin:0;padding:12px 14px;overflow:auto;background:transparent}
.md-code-block code{background:transparent;padding:0;font-size:.88em;line-height:1.55}
.tok-kw{color:#2f5b4a;font-weight:600}.tok-str{color:#8a4b2a}.tok-num{color:#2e5b88}.tok-com{color:#6f7772;font-style:italic}.tok-fn{color:#6b4682}
blockquote{margin-inline:0;padding:.4em 1em;border-inline-start:3px solid var(--accent);color:var(--soft);background:#f3f0e8}
.md-callout{padding:12px 14px;border:1px solid var(--line);border-inline-start:4px solid var(--accent);border-radius:6px;background:#f3f0e8;break-inside:avoid}
.callout-title{font-weight:700;font-size:.92em;margin-bottom:.3em;color:var(--accent)}
.md-callout-warning,.md-callout-caution{border-inline-start-color:#a24b33}.md-callout-warning .callout-title,.md-callout-caution .callout-title{color:#a24b33}
.md-table-wrap{overflow:auto;margin:0 0 1em}
table{border-collapse:collapse;width:100%;font-size:.95em;break-inside:avoid}
th,td{border:1px solid var(--line);padding:8px 10px;text-align:start}
th{background:var(--code);font-weight:600}
mark{background:#f3e5a6;color:inherit;padding:.05em .2em;border-radius:3px}
hr{border:0;border-top:1px solid var(--line);margin:1.8em 0}
img{max-width:100%;height:auto;border-radius:6px}
.md-math-inline,.md-math-block{font-family:"Cambria Math","STIX Two Math","Times New Roman",Georgia,serif}
.md-math-block{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:.2em;padding:12px 14px;background:#f5f2ea;border-radius:8px;overflow:auto;font-size:1.12em;break-inside:avoid}
.m-frac{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 .16em;line-height:1.1}
.m-num{padding:0 .22em;border-bottom:1px solid currentColor}
.m-den{padding:.06em .22em 0}
.m-sqrt{display:inline-flex;align-items:stretch;vertical-align:middle}
.m-sqrt-sign{font-size:1.15em;line-height:1;padding-inline-end:.06em}
.m-sqrt-body{border-top:1px solid currentColor;padding:0 .15em}
.m-root-idx{font-size:.65em;margin-inline-end:-.18em;align-self:flex-start}
.m-scripted{display:inline-flex;align-items:center}
.m-subsup{display:inline-flex;flex-direction:column;font-size:.72em;line-height:1.05;margin-inline-start:.06em}
.m-limits{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;line-height:1.05;margin:0 .16em}
.m-lim-sup,.m-lim-sub{font-size:.68em}.m-op-big{font-size:1.5em;line-height:1}.m-op{margin:0 .16em}.m-func,.m-rm,.m-text{font-style:normal}
.m-matrix-wrap,.m-cases{display:inline-flex;align-items:center;vertical-align:middle;gap:.16em}
.m-delim,.m-brace{font-size:2em;font-weight:300;line-height:1}
.m-matrix,.m-case-grid,.m-binom{display:inline-flex;flex-direction:column;gap:.18em}
.m-mat-row,.m-case-row{display:flex;gap:.7em;justify-content:center}
.m-case-row{justify-content:flex-start}.m-case-cond{color:var(--soft)}
.m-overline{text-decoration:overline}.m-underline{text-decoration:underline}
.m-accent{position:relative;display:inline-flex;flex-direction:column;align-items:center;line-height:1}.m-accent-mark{font-size:.7em;line-height:.6}
@media print{body{padding:0;background:#fff}article{max-width:none}}
`.trim();

  function buildStandaloneHtml(title, source, font, lang) {
    const rendered = MDStudio.parse(source, { standalone: true }).html;
    const cls = font === 'serif' ? ' class="serif"' : '';
    const safeTitle = MDStudio.escapeHtml(title || 'Document');
    const safeLang = MDStudio.escapeHtml(lang || 'en');
    return `<!doctype html>
<html lang="${safeLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src https: http: data:;">
<title>${safeTitle}</title>
<style>${EXPORT_CSS}</style>
</head>
<body>
<article${cls}>
${rendered}
</article>
</body>
</html>
`;
  }

  function exportHtml(title, source, font, lang) {
    const doc = buildStandaloneHtml(title, source, font, lang);
    triggerDownload(doc, safeFileName(title, 'html'), 'text/html;charset=utf-8');
  }

  function exportMarkdown(title, source) {
    triggerDownload(String(source ?? ''), safeFileName(title, 'md'), 'text/markdown;charset=utf-8');
  }

  function exportPdf(title) {
    const prevTitle = document.title;
    if (title) document.title = String(title);
    const restore = () => { document.title = prevTitle; };
    window.addEventListener('afterprint', restore, { once: true });
    setTimeout(() => {
      try {
        window.print();
      } finally {
        setTimeout(restore, 1500);
      }
    }, 60);
  }

  function exportBackup(state) {
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(MDStorage.exportBackupPayload(state), `md-studio-backup-${stamp}.json`, 'application/json;charset=utf-8');
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch { /* fall through to textarea fallback */ }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return Boolean(ok);
    } catch {
      return false;
    }
  }

  return {
    safeFileName,
    buildStandaloneHtml,
    exportHtml,
    exportMarkdown,
    exportPdf,
    exportBackup,
    copyText
  };
})();
