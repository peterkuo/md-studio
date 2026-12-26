# MD Studio

A calm, zero-upload **dual-pane Markdown editor** for desktops, tablets, and phones. Write Markdown on the left and view a live, publication-grade preview on the right with built-in LaTeX-style math formulas, syntax-highlighted code blocks, interactive checklists, multi-note storage, and one-click **HTML / PDF / Markdown** export.

> **Live app** (pending initial GH publication): `https://peterkuo.github.io/md-studio/`
>
> **App directory**: [TaiOne Web Apps](https://peterkuo.github.io/webApps/)

*Current release: `v001 · Beta` (English and Traditional Chinese UI; all 18 directory names prepared).*

## Core features

- **Dual-pane live editor** — Side-by-side writing and preview on desktop with a draggable split divider (25%–75%) and toggleable scroll sync; clean **Write / Preview** tab switcher on phones.
- **Zero-dependency math rendering** — Renders inline (`$E = mc^2$`) and display (`$$…$$`) formulas locally including fractions, binomials, square/n-th roots, sums, integrals, limits, Greek letters, accents, blackboard bold, matrices, and `cases` — zero CDN fonts or scripts.
- **Built-in syntax highlighting** — Highlights JavaScript/TypeScript, Python, HTML/XML, CSS, JSON, SQL, Bash/Shell, Go, Rust, C/C++/Java, YAML, and Markdown blocks with a one-click copy button.
- **One-click export & JSON backup** — Export standalone styled `.html` (zero external dependencies, strict CSP), print-ready `.pdf` (clean preview-only `@media print` layout), raw `.md`, copy HTML/Markdown, import `.md`/`.txt`, and back up or restore all notes as JSON.
- **Multi-note drawer** — Search notes, create, rename, duplicate, and delete with a 4.5-second Top Layer **Undo** toast.
- **Privacy & offline first** — 100% client-side, no login, no ads, no uploads. Notes remain strictly in your browser’s local storage.
- **Themes & typography** — System / Light / Dark themes, Clean Sans / Editorial Serif preview font, line wrap toggle, dynamic heading outline (TOC), and keyboard shortcuts (`Ctrl/⌘+B`, `Ctrl/⌘+I`, `Ctrl/⌘+K`, `Tab`, `Esc`, `?`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/md-studio/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, notes, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Active unsaved edits prevent an automatic mid-session reload. Both modes can use their last complete copy offline. Clearing site data can remove cached versions.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy. The saved HTML file stays on that version even when online; download it again for updates.

- **iPhone / iPad**: Open in Safari → Share → **Add to Home Screen** → Add.
- **Android**: Open in Chrome → `⋮` menu → **Install** or **Add to Home screen**.

Launch once online to cache the app for offline use.

## Version history

Open **?** (Help) and expand **Version history** while online. The three most recent older releases appear first. Choose **Open** to view a fixed version in a separate tab with isolated storage, or **Download** to keep its standalone HTML.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

`prepare-preview.mjs` prepares the preview version (`v001`) and builds `offline.html`. Open [the preview](http://127.0.0.1:4173/). Check `tools/directory-names.json` before public directory sync.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md) · [Rights](docs/RIGHTS.md)
