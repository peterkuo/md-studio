'use strict';

// Pure zero-dependency Markdown + GFM + Callouts + Syntax Highlighter + LaTeX Math renderer.
// Strictly escapes raw HTML and sanitizes URLs. Zero external dependencies.

const MDStudio = (() => {
  function escapeHtml(text) {
    return String(text ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function sanitizeUrl(raw) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('#') || trimmed.startsWith('./') || trimmed.startsWith('../')) {
      return trimmed;
    }
    // Disallow protocol-relative or dangerous schemes
    if (/^\/\//.test(trimmed)) return '';
    const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed);
    if (!scheme) return '';
    const s = scheme[1].toLowerCase();
    if (s === 'https' || s === 'http' || s === 'mailto') return trimmed;
    return '';
  }

  function slugify(text, seen) {
    const base = String(text ?? '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]+/gu, '')
      .trim()
      .replace(/\s+/g, '-') || 'section';
    const count = seen.get(base) || 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  }

  // ---------- LaTeX Math Renderer (pure DOM/HTML, zero CDN) ----------
  const MATH_SYMBOLS = Object.freeze({
    // Greek lowercase
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ϵ', varepsilon: 'ε',
    zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ',
    lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', omicron: 'ο', pi: 'π', varpi: 'ϖ',
    rho: 'ρ', varrho: 'ϱ', sigma: 'σ', varsigma: 'ς', tau: 'τ', upsilon: 'υ',
    phi: 'ϕ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
    // Greek uppercase
    Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π',
    Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
    // Common operators & symbols
    infty: '∞', partial: '∂', nabla: '∇', pm: '±', mp: '∓',
    times: '×', div: '÷', cdot: '·', ast: '∗', star: '⋆', circ: '∘', bullet: '•',
    leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠', approx: '≈',
    equiv: '≡', sim: '∼', simeq: '≃', cong: '≅', propto: '∝', ll: '≪', gg: '≫',
    in: '∈', notin: '∉', ni: '∋', subset: '⊂', supset: '⊃', subseteq: '⊆', supseteq: '⊇',
    cup: '∪', cap: '∩', setminus: '∖', emptyset: '∅', varnothing: '∅',
    forall: '∀', exists: '∃', nexists: '∄', neg: '¬', land: '∧', lor: '∨',
    oplus: '⊕', otimes: '⊗', perp: '⊥', parallel: '∥', angle: '∠', triangle: '△',
    therefore: '∴', because: '∵', prime: '′', ell: 'ℓ', hbar: 'ℏ', Re: 'ℜ', Im: 'ℑ',
    // Arrows
    to: '→', rightarrow: '→', leftarrow: '←', leftrightarrow: '↔',
    Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔', implies: '⟹', iff: '⟺',
    mapsto: '↦', uparrow: '↑', downarrow: '↓', nearrow: '↗', searrow: '↘',
    // Dots & spacing
    ldots: '…', dots: '…', cdots: '⋯', vdots: '⋮', ddots: '⋱',
    quad: '\u2003', qquad: '\u2003\u2003', ',': '\u2009', ';': '\u2005', ':': '\u2004', '!': '', ' ': ' ',
    // Escaped chars
    '{': '{', '}': '}', '%': '%', '$': '$', '&': '&', '_': '_', '#': '#', '\\': '<br>'
  });

  const BIG_OPS = Object.freeze({
    sum: '∑', prod: '∏', coprod: '∐', int: '∫', iint: '∬', iiint: '∭', oint: '∮',
    bigcup: '⋃', bigcap: '⋂', bigoplus: '⨁', bigotimes: '⨂'
  });

  const NAMED_LIMITS = new Set(['lim', 'limsup', 'liminf', 'max', 'min', 'sup', 'inf', 'arg', 'argmin', 'argmax']);
  const NAMED_FUNCS = new Set([
    'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan',
    'sinh', 'cosh', 'tanh', 'log', 'ln', 'lg', 'exp', 'det', 'dim', 'ker', 'deg', 'gcd', 'mod'
  ]);
  const ACCENTS = Object.freeze({
    hat: '^', widetilde: '~', tilde: '~', bar: '¯', vec: '→', dot: '˙', ddot: '¨'
  });
  const BLACKBOARD = Object.freeze({
    R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ', P: 'ℙ', E: '𝔼', F: '𝔽', H: 'ℍ'
  });

  function renderMath(rawSrc, displayMode) {
    const src = String(rawSrc ?? '').trim();
    if (!src) return '';
    let pos = 0;

    function peek() { return src[pos] || ''; }
    function skipSpaces() { while (pos < src.length && /\s/.test(src[pos])) pos++; }

    function readBraced(depth) {
      skipSpaces();
      if (src[pos] === '{') {
        pos++;
        const html = parseSeq(depth + 1, '}');
        if (src[pos] === '}') pos++;
        return html;
      }
      return parseAtom(depth + 1);
    }

    function readRawBraced() {
      skipSpaces();
      if (src[pos] !== '{') return src[pos++] || '';
      pos++;
      let out = '', lvl = 1;
      while (pos < src.length && lvl > 0) {
        const ch = src[pos++];
        if (ch === '{') lvl++;
        else if (ch === '}') { lvl--; if (lvl === 0) break; }
        out += ch;
      }
      return out;
    }

    function readBracketRaw() {
      skipSpaces();
      if (src[pos] !== '[') return '';
      pos++;
      let out = '';
      while (pos < src.length && src[pos] !== ']') out += src[pos++];
      if (src[pos] === ']') pos++;
      return out;
    }

    function readCommand() {
      if (src[pos] !== '\\') return '';
      pos++;
      if (pos >= src.length) return '';
      const ch = src[pos];
      if (/[a-zA-Z]/.test(ch)) {
        let cmd = '';
        while (pos < src.length && /[a-zA-Z]/.test(src[pos])) cmd += src[pos++];
        return cmd;
      }
      pos++;
      return ch;
    }

    function parseMatrix(env, depth) {
      const endToken = `\\end{${env}}`;
      const endIdx = src.indexOf(endToken, pos);
      const body = endIdx === -1 ? src.slice(pos) : src.slice(pos, endIdx);
      pos = endIdx === -1 ? src.length : endIdx + endToken.length;

      const rows = body.split(/\\\\/).map(r => r.trim()).filter(r => r.length > 0);
      const rowsHtml = rows.map(row => {
        const cols = row.split('&').map(c => renderMath(c.trim(), false));
        if (env === 'cases') {
          return `<div class="m-case-row">${cols.map((c, i) =>
            `<span class="m-case-cell${i === 1 ? ' m-case-cond' : ''}">${c}</span>`).join('')}</div>`;
        }
        return `<div class="m-mat-row">${cols.map(c => `<span class="m-mat-cell">${c}</span>`).join('')}</div>`;
      }).join('');

      if (env === 'cases') {
        return `<span class="m-cases"><span class="m-brace">{</span><span class="m-case-grid">${rowsHtml}</span></span>`;
      }
      const delimMap = {
        pmatrix: ['(', ')'], bmatrix: ['[', ']'], Bmatrix: ['{', '}'],
        vmatrix: ['|', '|'], Vmatrix: ['‖', '‖'], matrix: ['', '']
      };
      const [l, r] = delimMap[env] || ['', ''];
      return `<span class="m-matrix-wrap">${l ? `<span class="m-delim">${escapeHtml(l)}</span>` : ''}` +
        `<span class="m-matrix">${rowsHtml}</span>` +
        `${r ? `<span class="m-delim">${escapeHtml(r)}</span>` : ''}</span>`;
    }

    function parseAtom(depth) {
      if (depth > 28) return '';
      skipSpaces();
      if (pos >= src.length) return '';
      const ch = src[pos];

      if (ch === '{') {
        pos++;
        const inner = parseSeq(depth + 1, '}');
        if (src[pos] === '}') pos++;
        return `<span class="m-group">${inner}</span>`;
      }
      if (ch === '\\') {
        const cmd = readCommand();
        if (cmd === 'left' || cmd === 'right') {
          skipSpaces();
          let delim = src[pos] || '';
          if (delim === '\\') {
            const dcmd = readCommand();
            if (dcmd === '{' || dcmd === '}') delim = dcmd;
            else delim = MATH_SYMBOLS[dcmd] || dcmd;
          } else {
            pos++;
          }
          if (delim === '.') return '';
          return `<span class="m-delim">${escapeHtml(delim)}</span>`;
        }
        if (cmd === 'begin') {
          const env = readRawBraced().trim();
          if (['pmatrix', 'bmatrix', 'Bmatrix', 'vmatrix', 'Vmatrix', 'matrix', 'cases'].includes(env)) {
            return parseMatrix(env, depth + 1);
          }
          return `<span class="m-cmd">\\begin{${escapeHtml(env)}}</span>`;
        }
        if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
          const num = readBraced(depth + 1);
          const den = readBraced(depth + 1);
          return `<span class="m-frac"><span class="m-num">${num}</span><span class="m-den">${den}</span></span>`;
        }
        if (cmd === 'binom' || cmd === 'dbinom') {
          const top = readBraced(depth + 1);
          const bot = readBraced(depth + 1);
          return `<span class="m-matrix-wrap"><span class="m-delim">(</span>` +
            `<span class="m-binom"><span class="m-btop">${top}</span><span class="m-bbot">${bot}</span></span>` +
            `<span class="m-delim">)</span></span>`;
        }
        if (cmd === 'sqrt') {
          const idx = readBracketRaw();
          const rad = readBraced(depth + 1);
          const idxHtml = idx ? `<sup class="m-root-idx">${renderMath(idx, false)}</sup>` : '';
          return `<span class="m-sqrt">${idxHtml}<span class="m-sqrt-sign" aria-hidden="true">√</span><span class="m-sqrt-body">${rad}</span></span>`;
        }
        if (cmd === 'text' || cmd === 'textrm' || cmd === 'operatorname') {
          return `<span class="m-text">${escapeHtml(readRawBraced())}</span>`;
        }
        if (cmd === 'mathrm') return `<span class="m-rm">${readBraced(depth + 1)}</span>`;
        if (cmd === 'mathbf' || cmd === 'textbf' || cmd === 'boldsymbol') {
          return `<strong class="m-bf">${readBraced(depth + 1)}</strong>`;
        }
        if (cmd === 'mathit' || cmd === 'textit') return `<em class="m-it">${readBraced(depth + 1)}</em>`;
        if (cmd === 'mathbb') {
          const raw = readRawBraced().trim();
          const mapped = [...raw].map(c => BLACKBOARD[c] || c).join('');
          return `<span class="m-bb">${escapeHtml(mapped)}</span>`;
        }
        if (cmd === 'mathcal') return `<span class="m-cal">${readBraced(depth + 1)}</span>`;
        if (cmd === 'overline') return `<span class="m-overline">${readBraced(depth + 1)}</span>`;
        if (cmd === 'underline') return `<span class="m-underline">${readBraced(depth + 1)}</span>`;
        if (Object.hasOwn(ACCENTS, cmd)) {
          return `<span class="m-accent"><span class="m-accent-mark">${ACCENTS[cmd]}</span><span>${readBraced(depth + 1)}</span></span>`;
        }
        if (Object.hasOwn(BIG_OPS, cmd)) {
          return `<span class="m-op-big" data-bigop="1">${BIG_OPS[cmd]}</span>`;
        }
        if (NAMED_LIMITS.has(cmd)) {
          return `<span class="m-func" data-bigop="1">${escapeHtml(cmd)}</span>`;
        }
        if (NAMED_FUNCS.has(cmd)) {
          return `<span class="m-func">${escapeHtml(cmd)}</span>`;
        }
        if (cmd === '\\') return '<br>';
        if (Object.hasOwn(MATH_SYMBOLS, cmd)) {
          const sym = MATH_SYMBOLS[cmd];
          return sym === '<br>' ? '<br>' : `<span class="m-sym">${escapeHtml(sym)}</span>`;
        }
        return `<span class="m-cmd">\\${escapeHtml(cmd)}</span>`;
      }

      pos++;
      if (ch === '-') return '<span class="m-op">−</span>';
      if (/[+=<>]/.test(ch)) return `<span class="m-op">${escapeHtml(ch)}</span>`;
      if (/[0-9]/.test(ch)) return `<span class="m-num-lit">${ch}</span>`;
      if (/[a-zA-Z]/.test(ch)) return `<i class="m-var">${ch}</i>`;
      return `<span>${escapeHtml(ch)}</span>`;
    }

    function parseSeq(depth, stopChar) {
      if (depth > 28) return '';
      let out = '';
      while (pos < src.length) {
        skipSpaces();
        if (pos >= src.length) break;
        if (stopChar && src[pos] === stopChar) break;
        const baseStart = pos;
        let base = parseAtom(depth);
        if (pos === baseStart) { pos++; continue; }

        let sub = null, sup = null;
        while (pos < src.length) {
          skipSpaces();
          if (src[pos] === '_') {
            pos++;
            sub = readBraced(depth + 1);
          } else if (src[pos] === '^') {
            pos++;
            sup = readBraced(depth + 1);
          } else {
            break;
          }
        }
        if (sub !== null || sup !== null) {
          if (displayMode && base.includes('data-bigop="1"')) {
            base = `<span class="m-limits">` +
              `${sup !== null ? `<span class="m-lim-sup">${sup}</span>` : ''}` +
              `<span class="m-lim-op">${base}</span>` +
              `${sub !== null ? `<span class="m-lim-sub">${sub}</span>` : ''}` +
              `</span>`;
          } else if (sub !== null && sup !== null) {
            base = `<span class="m-scripted">${base}<span class="m-subsup"><sup>${sup}</sup><sub>${sub}</sub></span></span>`;
          } else if (sup !== null) {
            base = `${base}<sup class="m-sup">${sup}</sup>`;
          } else {
            base = `${base}<sub class="m-sub">${sub}</sub>`;
          }
        }
        out += base;
      }
      return out;
    }

    const inner = parseSeq(0, null);
    if (displayMode) {
      return `<div class="md-math-block" role="math" aria-label="${escapeHtml(src)}">${inner}</div>`;
    }
    return `<span class="md-math-inline" role="math" aria-label="${escapeHtml(src)}">${inner}</span>`;
  }

  // ---------- Pure-JS Syntax Highlighter ----------
  const LANG_ALIASES = Object.freeze({
    js: 'js', javascript: 'js', mjs: 'js', cjs: 'js', ts: 'js', typescript: 'js', jsx: 'js', tsx: 'js',
    py: 'py', python: 'py',
    html: 'xml', xml: 'xml', svg: 'xml', htm: 'xml',
    css: 'css', scss: 'css', less: 'css',
    json: 'json',
    sql: 'sql',
    sh: 'sh', bash: 'sh', shell: 'sh', zsh: 'sh',
    go: 'go', rust: 'rust', rs: 'rust', c: 'c', cpp: 'c', h: 'c', java: 'c', cs: 'c',
    yml: 'yml', yaml: 'yml',
    md: 'md', markdown: 'md'
  });

  const KEYWORDS = Object.freeze({
    js: /^(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|this|class|extends|super|import|export|from|default|try|catch|finally|throw|async|await|typeof|instanceof|in|of|void|delete|yield|static|interface|type|enum|as|implements|public|private|protected|readonly)$/,
    py: /^(?:def|class|return|if|elif|else|for|while|break|continue|pass|import|from|as|try|except|finally|raise|with|lambda|yield|global|nonlocal|assert|del|and|or|not|in|is|async|await|None|True|False)$/,
    sql: /^(?:SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|DROP|ALTER|JOIN|INNER|LEFT|RIGHT|OUTER|ON|AS|AND|OR|NOT|NULL|IS|IN|ORDER|BY|GROUP|HAVING|LIMIT|OFFSET|DISTINCT|COUNT|SUM|AVG|MAX|MIN|ASC|DESC|PRIMARY|KEY|INDEX|UNION|ALL|CASE|WHEN|THEN|ELSE|END)$/i,
    sh: /^(?:if|then|else|elif|fi|for|while|do|done|case|esac|function|export|local|return|exit|echo|cd|ls|mkdir|rm|cp|mv|cat|grep|sed|awk|curl|git|npm|node|python|true|false)$/,
    go: /^(?:package|import|func|var|const|type|struct|interface|map|chan|go|defer|return|if|else|for|range|switch|case|default|break|continue|select|fallthrough|nil|true|false)$/,
    rust: /^(?:fn|let|mut|const|struct|enum|impl|trait|pub|mod|use|match|if|else|loop|while|for|in|return|break|continue|where|as|ref|move|async|await|unsafe|self|Self|Some|None|Ok|Err|true|false)$/,
    c: /^(?:int|long|short|char|float|double|void|bool|boolean|const|static|struct|enum|class|public|private|protected|return|if|else|for|while|do|switch|case|break|continue|default|new|null|nullptr|true|false|include|define|namespace|using|try|catch|throw|final|override)$/
  });

  function spanTok(cls, text) {
    return `<span class="tok-${cls}">${escapeHtml(text)}</span>`;
  }

  function highlightCode(code, rawLang) {
    const lang = LANG_ALIASES[String(rawLang || '').toLowerCase().trim()] || '';
    if (!lang) return escapeHtml(code);

    if (lang === 'xml') {
      return highlightXml(code);
    }
    if (lang === 'json') {
      return highlightJson(code);
    }
    if (lang === 'css') {
      return highlightCss(code);
    }
    if (lang === 'yml') {
      return highlightYaml(code);
    }
    if (lang === 'md') {
      return highlightMarkdownSrc(code);
    }

    const kw = KEYWORDS[lang];
    const hashComment = lang === 'py' || lang === 'sh';
    const dashComment = lang === 'sql';
    const out = [];
    let i = 0;
    while (i < code.length) {
      const ch = code[i];
      // Comments
      if (!hashComment && !dashComment && ch === '/' && code[i + 1] === '/') {
        const end = code.indexOf('\n', i);
        const slice = end === -1 ? code.slice(i) : code.slice(i, end);
        out.push(spanTok('com', slice));
        i += slice.length;
        continue;
      }
      if (!hashComment && !dashComment && ch === '/' && code[i + 1] === '*') {
        const end = code.indexOf('*/', i + 2);
        const slice = end === -1 ? code.slice(i) : code.slice(i, end + 2);
        out.push(spanTok('com', slice));
        i += slice.length;
        continue;
      }
      if (hashComment && ch === '#') {
        const end = code.indexOf('\n', i);
        const slice = end === -1 ? code.slice(i) : code.slice(i, end);
        out.push(spanTok('com', slice));
        i += slice.length;
        continue;
      }
      if (dashComment && ch === '-' && code[i + 1] === '-') {
        const end = code.indexOf('\n', i);
        const slice = end === -1 ? code.slice(i) : code.slice(i, end);
        out.push(spanTok('com', slice));
        i += slice.length;
        continue;
      }
      // Strings
      if (ch === '"' || ch === "'" || (lang === 'js' && ch === '`')) {
        let j = i + 1;
        while (j < code.length) {
          if (code[j] === '\\') { j += 2; continue; }
          if (code[j] === ch) { j++; break; }
          if (ch !== '`' && code[j] === '\n') break;
          j++;
        }
        out.push(spanTok('str', code.slice(i, j)));
        i = j;
        continue;
      }
      // Numbers
      if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_$]/.test(code[i - 1]))) {
        let j = i + 1;
        while (j < code.length && /[0-9a-fA-FxXoObB._]/.test(code[j])) j++;
        out.push(spanTok('num', code.slice(i, j)));
        i = j;
        continue;
      }
      // Identifiers & keywords
      if (/[A-Za-z_$]/.test(ch)) {
        let j = i + 1;
        while (j < code.length && /[A-Za-z0-9_$]/.test(code[j])) j++;
        const word = code.slice(i, j);
        if (kw && kw.test(word)) out.push(spanTok('kw', word));
        else if (/^(?:true|false|null|undefined|NaN|Infinity)$/.test(word)) out.push(spanTok('num', word));
        else if (code[j] === '(') out.push(spanTok('fn', word));
        else out.push(escapeHtml(word));
        i = j;
        continue;
      }
      out.push(escapeHtml(ch));
      i++;
    }
    return out.join('');
  }

  function highlightXml(code) {
    return code.replace(/(<!--[\s\S]*?-->)|(<\/?[A-Za-z][\w:-]*)|(\s[A-Za-z_:][\w.:-]*(?=\s*=))|("[^"]*"|'[^']*')|(\/?>)/g,
      (m, com, tag, attr, str, close) => {
        if (com) return spanTok('com', com);
        if (tag) return spanTok('kw', tag);
        if (attr) return spanTok('fn', attr);
        if (str) return spanTok('str', str);
        if (close) return spanTok('kw', close);
        return escapeHtml(m);
      });
  }

  function highlightJson(code) {
    let out = '';
    const re = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
    let last = 0;
    for (const m of code.matchAll(re)) {
      out += escapeHtml(code.slice(last, m.index));
      if (m[1]) {
        out += spanTok(m[2] ? 'fn' : 'str', m[1]) + escapeHtml(m[2] || '');
      } else {
        out += spanTok('num', m[0]);
      }
      last = m.index + m[0].length;
    }
    return out + escapeHtml(code.slice(last));
  }

  function highlightCss(code) {
    let out = '';
    const re = /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(#[0-9a-fA-F]{3,8}\b)|(\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|dvh|svh|s|ms|deg|fr)?\b)|([@a-zA-Z-]+(?=\s*:))|([.#][a-zA-Z_-][\w-]*)/g;
    let last = 0;
    for (const m of code.matchAll(re)) {
      out += escapeHtml(code.slice(last, m.index));
      if (m[1]) out += spanTok('com', m[1]);
      else if (m[2]) out += spanTok('str', m[2]);
      else if (m[3] || m[4]) out += spanTok('num', m[0]);
      else if (m[5]) out += spanTok('fn', m[5]);
      else if (m[6]) out += spanTok('kw', m[6]);
      last = m.index + m[0].length;
    }
    return out + escapeHtml(code.slice(last));
  }

  function highlightYaml(code) {
    return code.split('\n').map(line => {
      if (/^\s*#/.test(line)) return spanTok('com', line);
      const kv = /^(\s*(?:-\s+)?)([^:\n#]+?)(:\s*)(.*)$/.exec(line);
      if (kv) {
        const val = kv[4];
        const valHtml = /^(?:true|false|null|~|\d+(?:\.\d+)?)$/.test(val.trim())
          ? spanTok('num', val)
          : /^["'].*["']$/.test(val.trim()) ? spanTok('str', val) : escapeHtml(val);
        return escapeHtml(kv[1]) + spanTok('fn', kv[2]) + escapeHtml(kv[3]) + valHtml;
      }
      return escapeHtml(line);
    }).join('\n');
  }

  function highlightMarkdownSrc(code) {
    return code.split('\n').map(line => {
      if (/^#{1,6}\s/.test(line)) return spanTok('kw', line);
      if (/^>\s?/.test(line)) return spanTok('com', line);
      return escapeHtml(line);
    }).join('\n');
  }

  // ---------- Inline Parser ----------
  function parseInline(raw, mathStore) {
    let s = String(raw ?? '');
    const tokens = [];
    const stash = html => {
      const key = `\u0000${tokens.length}\u0000`;
      tokens.push(html);
      return key;
    };

    // Inline code first (protects math, HTML, asterisks inside backticks)
    s = s.replace(/(`+)([^`]|[\s\S]*?[^`])\1(?!`)/g, (_, __, content) => {
      return stash(`<code>${escapeHtml(content)}</code>`);
    });

    // Inline math $...$ (avoid matching currency like "$5 and $10" with leading/trailing spaces)
    s = s.replace(/\$([^\s$](?:[^$\n]*?[^\s$])?)\$/g, (m, expr, offset, full) => {
      if (full[offset - 1] === '\\') return m;
      if (/^\d/.test(expr) && /\s/.test(expr)) return m;
      const rendered = mathStore ? mathStore(expr, false) : renderMath(expr, false);
      return stash(rendered);
    });

    // Escaped characters
    s = s.replace(/\\([\\`*_{}[\]()#+\-.!~=$|])/g, (_, ch) => stash(escapeHtml(ch)));

    // Images ![alt](url "title")
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, alt, url, title) => {
      const safe = sanitizeUrl(url);
      if (!safe) return escapeHtml(alt);
      const tAttr = title ? ` title="${escapeHtml(title)}"` : '';
      return stash(`<img src="${escapeHtml(safe)}" alt="${escapeHtml(alt)}" loading="lazy"${tAttr}>`);
    });

    // Links [label](url "title")
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, label, url, title) => {
      const safe = sanitizeUrl(url);
      if (!safe) return escapeHtml(label);
      const tAttr = title ? ` title="${escapeHtml(title)}"` : '';
      const isExt = /^https?:\/\//i.test(safe);
      const rel = isExt ? ' target="_blank" rel="noopener noreferrer"' : '';
      return stash(`<a href="${escapeHtml(safe)}"${tAttr}${rel}>${escapeHtml(label)}</a>`);
    });

    // Autolinks <https://...>
    s = s.replace(/<(https?:\/\/[^\s<>]+)>/g, (_, url) => {
      const safe = sanitizeUrl(url);
      if (!safe) return escapeHtml(url);
      return stash(`<a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${escapeHtml(safe)}</a>`);
    });

    // Escape remaining raw HTML
    s = escapeHtml(s);

    // Bold + Italic, Bold, Italic, Strikethrough, Highlight
    s = s.replace(/\*\*\*([^\n*]+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    s = s.replace(/\*\*([^\n*]+?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^\n_]+?)__/g, '<strong>$1</strong>');
    s = s.replace(/\*([^\s*\n](?:[^\n*]*?[^\s*\n])?)\*/g, '<em>$1</em>');
    s = s.replace(/(^|[\s(])_([^\s_\n](?:[^\n_]*?[^\s_\n])?)_(?=$|[\s).,!?:;])/g, '$1<em>$2</em>');
    s = s.replace(/~~([^\n~]+?)~~/g, '<del>$1</del>');
    s = s.replace(/==([^\n=]+?)==/g, '<mark>$1</mark>');

    // Restore stashed tokens (single pass enough since code/math/links don't nest tokens)
    return s.replace(/\u0000(\d+)\u0000/g, (_, idx) => tokens[Number(idx)] ?? '');
  }

  // ---------- Block Parser ----------
  const CALLOUT_TYPES = new Set(['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION']);

  function splitTableRow(line) {
    let trimmed = line.trim();
    if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
    if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
    const cells = [];
    let cur = '';
    for (let i = 0; i < trimmed.length; i++) {
      if (trimmed[i] === '\\' && trimmed[i + 1] === '|') { cur += '|'; i++; continue; }
      if (trimmed[i] === '|') { cells.push(cur.trim()); cur = ''; continue; }
      cur += trimmed[i];
    }
    cells.push(cur.trim());
    return cells;
  }

  function parseTableAlign(line) {
    if (!line || !line.includes('-')) return null;
    const cells = splitTableRow(line);
    if (!cells.length) return null;
    const aligns = [];
    for (const c of cells) {
      if (!/^:?-{3,}:?$/.test(c)) return null;
      if (c.startsWith(':') && c.endsWith(':')) aligns.push('center');
      else if (c.endsWith(':')) aligns.push('right');
      else if (c.startsWith(':')) aligns.push('left');
      else aligns.push('');
    }
    return aligns;
  }

  function parse(source, options = {}) {
    const copyLabel = escapeHtml(options.copyLabel || 'Copy');
    const lines = String(source ?? '').replaceAll('\r\n', '\n').replaceAll('\r', '\n').split('\n');
    const toc = [];
    const seenSlugs = new Map();
    const out = [];
    let i = 0;

    function parseBlocks(start, end, depth = 0) {
      if (depth > 12) return '';
      const blocks = [];
      let idx = start;
      while (idx < end) {
        const line = lines[idx];
        const trimmed = line.trim();

        if (!trimmed) { idx++; continue; }

        // Fenced code block
        const fence = /^(`{3,}|~{3,})([^\s`]*)/.exec(trimmed);
        if (fence) {
          const marker = fence[1];
          const lang = fence[2] || '';
          const body = [];
          idx++;
          while (idx < end && !lines[idx].trim().startsWith(marker)) {
            body.push(lines[idx]);
            idx++;
          }
          if (idx < end) idx++;
          const rawCode = body.join('\n');
          const highlighted = highlightCode(rawCode, lang);
          const langLabel = lang ? `<span class="code-lang">${escapeHtml(lang)}</span>` : '<span class="code-lang">text</span>';
          const copyBtn = options.standalone
            ? ''
            : `<button type="button" class="code-copy" data-copy-code="1" aria-label="${copyLabel}">${copyLabel}</button>`;
          blocks.push(
            `<div class="md-code-block"><div class="code-head">${langLabel}${copyBtn}</div>` +
            `<pre><code data-lang="${escapeHtml(lang)}">${highlighted}</code></pre></div>`
          );
          continue;
        }

        // Display math block $$...$$
        if (trimmed.startsWith('$$')) {
          const singleLine = trimmed.length > 4 && trimmed.endsWith('$$');
          if (singleLine) {
            const expr = trimmed.slice(2, -2).trim();
            blocks.push(renderMath(expr, true));
            idx++;
            continue;
          }
          const body = [trimmed.slice(2)];
          idx++;
          while (idx < end) {
            const l = lines[idx];
            const t = l.trim();
            if (t.endsWith('$$')) {
              body.push(t.slice(0, -2));
              idx++;
              break;
            }
            body.push(l);
            idx++;
          }
          blocks.push(renderMath(body.join('\n'), true));
          continue;
        }

        // ATX Heading
        const hMatch = /^(#{1,6})\s+(.+?)(?:\s+#+)?$/.exec(trimmed);
        if (hMatch) {
          const level = hMatch[1].length;
          const plainText = hMatch[2].replace(/[*_`~=\[\]]/g, '').trim();
          const id = slugify(plainText, seenSlugs);
          if (depth === 0) toc.push({ level, text: plainText, id });
          blocks.push(`<h${level} id="${escapeHtml(id)}">${parseInline(hMatch[2])}</h${level}>`);
          idx++;
          continue;
        }

        // Horizontal rule
        if (/^(?:---+|\*\*\*+|___+)$/.test(trimmed.replace(/\s+/g, ''))) {
          blocks.push('<hr>');
          idx++;
          continue;
        }

        // Blockquote / Callout
        if (/^\s*>/.test(line)) {
          const bqStart = idx;
          const qLines = [];
          while (idx < end && /^\s*>/.test(lines[idx])) {
            qLines.push(lines[idx].replace(/^\s*>\s?/, ''));
            idx++;
          }
          const callout = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/i.exec(qLines[0] || '');
          if (callout && CALLOUT_TYPES.has(callout[1].toUpperCase())) {
            const kind = callout[1].toUpperCase();
            const title = callout[2].trim() || kind[0] + kind.slice(1).toLowerCase();
            const innerMd = qLines.slice(1).join('\n');
            const innerHtml = parse(innerMd, { ...options, _nested: true }).html;
            blocks.push(
              `<aside class="md-callout md-callout-${kind.toLowerCase()}">` +
              `<div class="callout-title">${escapeHtml(title)}</div>` +
              `<div class="callout-body">${innerHtml}</div></aside>`
            );
          } else {
            const saved = lines.slice(bqStart, idx);
            for (let k = 0; k < qLines.length; k++) lines[bqStart + k] = qLines[k];
            const innerHtml = parseBlocks(bqStart, bqStart + qLines.length, depth + 1);
            for (let k = 0; k < saved.length; k++) lines[bqStart + k] = saved[k];
            blocks.push(`<blockquote>${innerHtml}</blockquote>`);
          }
          continue;
        }

        // GFM Table
        if (idx + 1 < end && line.includes('|') && parseTableAlign(lines[idx + 1])) {
          const headers = splitTableRow(line);
          const aligns = parseTableAlign(lines[idx + 1]);
          idx += 2;
          const rows = [];
          while (idx < end && lines[idx].trim() && lines[idx].includes('|')) {
            rows.push(splitTableRow(lines[idx]));
            idx++;
          }
          const alignStyle = col => aligns[col] ? ` style="text-align:${aligns[col]}"` : '';
          const thead = `<thead><tr>${headers.map((h, c) =>
            `<th${alignStyle(c)}>${parseInline(h)}</th>`).join('')}</tr></thead>`;
          const tbody = rows.length
            ? `<tbody>${rows.map(r =>
              `<tr>${headers.map((_, c) =>
                `<td${alignStyle(c)}>${parseInline(r[c] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody>`
            : '';
          blocks.push(`<div class="md-table-wrap"><table>${thead}${tbody}</table></div>`);
          continue;
        }

        // Lists (unordered, ordered, task lists, nested via indentation)
        const listMatch = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(line);
        if (listMatch) {
          const { html: listHtml, next } = parseList(idx, end, listMatch[1].length);
          blocks.push(listHtml);
          idx = next;
          continue;
        }

        // Paragraph
        const pLines = [];
        while (idx < end) {
          const cur = lines[idx];
          const curTrim = cur.trim();
          if (!curTrim) break;
          if (/^(#{1,6})\s+/.test(curTrim)) break;
          if (/^(`{3,}|~{3,})/.test(curTrim)) break;
          if (curTrim.startsWith('$$')) break;
          if (/^\s*>/.test(cur)) break;
          if (/^(\s*)([-*+]|\d+[.)])\s+/.test(cur)) break;
          if (/^(?:---+|\*\*\*+|___+)$/.test(curTrim.replace(/\s+/g, ''))) break;
          if (idx + 1 < end && cur.includes('|') && parseTableAlign(lines[idx + 1])) break;
          pLines.push(curTrim);
          idx++;
        }
        blocks.push(`<p>${pLines.map(l => parseInline(l)).join('<br>')}</p>`);
      }
      return blocks.join('\n');
    }

    function parseList(start, end, baseIndent) {
      const first = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(lines[start]);
      const ordered = /^\d/.test(first[2]);
      const tag = ordered ? 'ol' : 'ul';
      const items = [];
      let idx = start;

      while (idx < end) {
        const cur = lines[idx];
        if (!cur.trim()) { idx++; break; }
        const m = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(cur);
        if (!m) break;
        const indent = m[1].length;
        if (indent < baseIndent) break;
        if (indent > baseIndent) {
          const sub = parseList(idx, end, indent);
          if (items.length) {
            items[items.length - 1] = items[items.length - 1].replace(/<\/li>$/, sub.html + '</li>');
          } else {
            items.push(`<li>${sub.html}</li>`);
          }
          idx = sub.next;
          continue;
        }
        const curOrdered = /^\d/.test(m[2]);
        if (curOrdered !== ordered) break;

        const text = m[3];
        const task = /^\[( |x|X)\]\s+(.*)$/.exec(text);
        if (task) {
          const checked = task[1].toLowerCase() === 'x';
          const chkAttr = options.standalone ? ' disabled' : ` data-task-line="${idx}"`;
          items.push(
            `<li class="md-task-item${checked ? ' is-done' : ''}">` +
            `<label><input type="checkbox"${checked ? ' checked' : ''}${chkAttr}>` +
            `<span>${parseInline(task[2])}</span></label></li>`
          );
        } else {
          items.push(`<li>${parseInline(text)}</li>`);
        }
        idx++;

        // Consume immediately nested lines with deeper indentation
        if (idx < end) {
          const nextM = /^(\s*)([-*+]|\d+[.)])\s+/.exec(lines[idx]);
          if (nextM && nextM[1].length > baseIndent) {
            const sub = parseList(idx, end, nextM[1].length);
            items[items.length - 1] = items[items.length - 1].replace(/<\/li>$/, sub.html + '</li>');
            idx = sub.next;
          }
        }
      }
      return { html: `<${tag}>${items.join('')}</${tag}>`, next: idx };
    }

    const html = parseBlocks(0, lines.length, 0);
    return { html, toc };
  }

  function stats(source) {
    const text = String(source ?? '');
    const cjk = (text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu) || []).length;
    const latinWords = (text
      .replace(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu, ' ')
      .match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
    const words = cjk + latinWords;
    const chars = text.replace(/\s+/g, '').length;
    const minutes = Math.max(1, Math.round(words / 220));
    return { words, chars, minutes };
  }

  function toggleTaskLine(source, lineIndex, checked) {
    const lines = String(source ?? '').replaceAll('\r\n', '\n').split('\n');
    if (lineIndex < 0 || lineIndex >= lines.length) return source;
    const updated = lines[lineIndex].replace(/^(\s*[-*+]\s+\[)( |x|X)(\])/, (_, pre, __, post) =>
      pre + (checked ? 'x' : ' ') + post);
    lines[lineIndex] = updated;
    return lines.join('\n');
  }

  return { parse, renderMath, highlightCode, stats, toggleTaskLine, escapeHtml, sanitizeUrl };
})();

if (typeof module !== 'undefined') module.exports = MDStudio;
