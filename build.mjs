import {
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = join(ROOT, "docs");
const SITE_DIR = join(ROOT, "site");
const STATIC_DIR = join(ROOT, "static");

const NAV = [
  { href: "index.html", label: "Start Here" },
  { href: "ai-study-plans.html", label: "Study Plans" },
  { href: "practice-quizzes.html", label: "Quizzes" },
  { href: "essay-feedback.html", label: "Essays" },
  { href: "math-refresher.html", label: "Math" },
  { href: "verify-answers.html", label: "Verify" },
  { href: "planners-and-logs.html", label: "Planners" },
  { href: "low-cost-resources.html", label: "Resources" },
];

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isExternal(href) {
  return /^(https?:|mailto:|tel:)/i.test(href);
}

function rewriteHref(href) {
  if (isExternal(href) || href.startsWith("#")) return href;
  return href.replace(/\.md(?=#|$)/, ".html");
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/<[^>]*>/g, "")
    .replace(/&[a-z]+;/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "section";
}

export function renderMath(value) {
  let out = String(value);

  out = out.replace(/\\text\{([^{}]*)\}/g, "$1");
  out = out.replace(/\\sqrt\{([^{}]*)\}/g, "√($1)");

  const wrapFractionPart = (part) => {
    const trimmed = part.trim();
    return /^[\w.]+$/.test(trimmed) ? trimmed : `(${trimmed})`;
  };

  let previous;
  do {
    previous = out;
    out = out.replace(
      /\\frac\{([^{}]*)\}\{([^{}]*)\}/g,
      (_match, numerator, denominator) =>
        `${wrapFractionPart(numerator)}/${wrapFractionPart(denominator)}`,
    );
  } while (out !== previous);

  out = out.replace(/\\left|\\right/g, "");
  out = out.replace(/\\times/g, "×");
  out = out.replace(/\\div/g, "÷");
  out = out.replace(/\\cdot/g, "·");
  out = out.replace(/\\pi/g, "π");
  out = out.replace(/\\geq/g, "≥");
  out = out.replace(/\\leq/g, "≤");
  out = out.replace(/\\approx/g, "≈");
  out = out.replace(/\\neq/g, "≠");
  out = out.replace(/\\pm/g, "±");
  out = out.replace(/\\%/g, "%");
  out = out.replace(/\\ /g, " ");
  out = out.replace(/\\[,;!]/g, " ");
  out = out.replace(/\^\{([^{}]+)\}/g, "<sup>$1</sup>");
  out = out.replace(/\^([A-Za-z0-9+-]+)/g, "<sup>$1</sup>");
  out = out.replace(/_\{([^{}]+)\}/g, "<sub>$1</sub>");
  out = out.replace(/_([A-Za-z0-9+-]+)/g, "<sub>$1</sub>");
  out = out.replace(/\\([a-zA-Z]+)/g, "$1");
  out = out.replace(/\s+/g, " ").trim();

  return out;
}

export function inline(text) {
  let out = escapeHtml(text);

  out = out.replace(/\\\((.+?)\\\)/g, (_match, math) => {
    return `<span class="math">${renderMath(math)}</span>`;
  });

  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label, href) => {
    const cleanHref = rewriteHref(href);
    const attrs = isExternal(cleanHref)
      ? ' target="_blank" rel="noopener noreferrer"'
      : "";
    return `<a href="${cleanHref}"${attrs}>${label}</a>`;
  });

  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");

  return out;
}

function splitRow(line) {
  let row = line.trim();
  if (row.startsWith("|")) row = row.slice(1);
  if (row.endsWith("|")) row = row.slice(0, -1);
  return row.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line) {
  if (!line || !line.includes("|")) return false;
  const cells = splitRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function renderTable(headerLine, separatorLine, bodyLines) {
  const header = splitRow(headerLine);
  const alignments = splitRow(separatorLine).map((cell) => {
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    if (left && right) return "center";
    if (right) return "right";
    return "left";
  });

  const headCells = header
    .map((cell, index) => {
      const align = alignments[index] ? ` style="text-align:${alignments[index]}"` : "";
      return `<th${align}>${inline(cell)}</th>`;
    })
    .join("");

  const bodyRows = bodyLines
    .map((line) => {
      const cells = splitRow(line);
      const row = header
        .map((_unused, index) => {
          const align = alignments[index]
            ? ` style="text-align:${alignments[index]}"`
            : "";
          return `<td${align}>${inline(cells[index] || "")}</td>`;
        })
        .join("");
      return `<tr>${row}</tr>`;
    })
    .join("");

  return `<div class="table-wrap"><table><thead><tr>${headCells}</tr></thead><tbody>${bodyRows}</tbody></table></div>`;
}

function startsBlock(line) {
  const trimmed = line.trim();
  return (
    !trimmed ||
    /^#{1,6}\s+/.test(trimmed) ||
    /^```/.test(trimmed) ||
    /^---+$/.test(trimmed) ||
    /^>\s?/.test(trimmed) ||
    /^[-*]\s+/.test(trimmed) ||
    /^\d+\.\s+/.test(trimmed) ||
    trimmed.startsWith("\\[") ||
    trimmed.includes("|")
  );
}

export function parseMarkdown(markdown) {
  const lines = String(markdown).replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  const slugs = new Map();

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) continue;

    if (trimmed.startsWith("```")) {
      const code = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        code.push(lines[i]);
        i += 1;
      }
      out.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
      continue;
    }

    if (trimmed.startsWith("\\[")) {
      const math = [trimmed.replace(/^\\\[/, "")];
      while (i < lines.length && !lines[i].includes("\\]")) {
        i += 1;
        if (i < lines.length) math.push(lines[i]);
      }
      if (i < lines.length) {
        math[math.length - 1] = math[math.length - 1].replace(/\\\]$/, "");
      }
      out.push(`<div class="math-display">${renderMath(escapeHtml(math.join(" ").trim()))}</div>`);
      continue;
    }

    const heading = /^(#{1,6})\s+(.+)$/.exec(trimmed);
    if (heading) {
      const level = heading[1].length;
      const rawText = heading[2].trim();
      const plain = rawText.replace(/[*`[\]]/g, "");
      const base = slugify(plain);
      const count = slugs.get(base) || 0;
      slugs.set(base, count + 1);
      const id = count ? `${base}-${count + 1}` : base;
      out.push(`<h${level} id="${id}">${inline(rawText)}</h${level}>`);
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      out.push("<hr>");
      continue;
    }

    if (trimmed.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headerLine = line;
      const separatorLine = lines[i + 1];
      const bodyLines = [];
      i += 2;
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        bodyLines.push(lines[i]);
        i += 1;
      }
      i -= 1;
      out.push(renderTable(headerLine, separatorLine, bodyLines));
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const quoteLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      i -= 1;
      out.push(`<blockquote><p>${inline(quoteLines.join(" "))}</p></blockquote>`);
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        let item = lines[i].trim().replace(/^[-*]\s+/, "");
        let checkbox = "";
        if (/^\[[ xX]\]\s+/.test(item)) {
          const checked = /^\[[xX]\]/.test(item);
          checkbox = `<input type="checkbox" disabled${checked ? " checked" : ""}> `;
          item = item.replace(/^\[[ xX]\]\s+/, "");
        }
        items.push(`<li>${checkbox}${inline(item)}</li>`);
        i += 1;
      }
      i -= 1;
      out.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const item = lines[i].trim().replace(/^\d+\.\s+/, "");
        items.push(`<li>${inline(item)}</li>`);
        i += 1;
      }
      i -= 1;
      out.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    const paragraph = [trimmed];
    while (i + 1 < lines.length && !startsBlock(lines[i + 1])) {
      i += 1;
      paragraph.push(lines[i].trim());
    }
    out.push(`<p>${inline(paragraph.join(" "))}</p>`);
  }

  return out.join("\n");
}

function walkMarkdown(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walkMarkdown(full));
    } else if (entry.endsWith(".md")) {
      files.push(full);
    }
  }
  return files;
}

function firstHeading(markdown) {
  const match = /^#\s+(.+)$/m.exec(markdown);
  return match ? match[1].replace(/[*`[\]]/g, "").trim() : "Back to Study";
}

function navHtml(outRel) {
  const pageDir = dirname(outRel);
  const prefix = pageDir === "." ? "" : relative(pageDir, ".").split(sep).join("/");
  const withPrefix = (target) => (prefix ? `${prefix}/${target}` : target);

  const links = NAV.map((item) => {
    const current = item.href === outRel ? ' aria-current="page"' : "";
    return `<a href="${withPrefix(item.href)}"${current}>${escapeHtml(item.label)}</a>`;
  }).join("\n        ");

  return {
    prefix,
    html: `<nav class="site-nav" aria-label="Guide sections">
        ${links}
      </nav>`,
  };
}

function pageTemplate({ title, body, outRel, printable }) {
  const { prefix, html: nav } = navHtml(outRel);
  const cssHref = prefix ? `${prefix}/style.css` : "style.css";
  const homeHref = prefix ? `${prefix}/index.html` : "index.html";
  const printButton = printable
    ? '<button type="button" class="print-button" onclick="window.print()">Print this page</button>'
    : "";
  const bodyClass = printable ? "printable-page" : "guide-page";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="A warm, practical study manual for adults returning to a GED or community-college placement test.">
  <title>${escapeHtml(title)} | Back to Study</title>
  <link rel="stylesheet" href="${cssHref}">
</head>
<body class="${bodyClass}">
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="${homeHref}">Back to <span>Study</span></a>
      ${nav}
    </div>
  </header>
  <div class="page">
    <main id="main">
      ${printButton}
      ${body}
    </main>
  </div>
  <footer class="site-footer">
    <p><strong>Back to Study</strong> is a free beginner manual from Asdale Dynamics, LLC.</p>
    <p>Text licensed under the MIT License. Verify current test rules with the official test provider or your local program.</p>
  </footer>
</body>
</html>
`;
}

export function build() {
  rmSync(SITE_DIR, { recursive: true, force: true });
  mkdirSync(SITE_DIR, { recursive: true });
  cpSync(join(STATIC_DIR, "style.css"), join(SITE_DIR, "style.css"));

  const files = walkMarkdown(DOCS_DIR);
  let pages = 0;

  for (const file of files) {
    const source = readFileSync(file, "utf8");
    const outRel = relative(DOCS_DIR, file).split(sep).join("/").replace(/\.md$/, ".html");
    const outFile = join(SITE_DIR, outRel);
    mkdirSync(dirname(outFile), { recursive: true });

    const printable = outRel.startsWith("printables/");
    const title = firstHeading(source);
    const body = parseMarkdown(source);
    writeFileSync(outFile, pageTemplate({ title, body, outRel, printable }), "utf8");
    pages += 1;
  }

  return { pages, siteDir: SITE_DIR };
}

const isCli = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isCli) {
  const result = build();
  console.log(`Built ${result.pages} pages in ${relative(ROOT, result.siteDir)}/`);
}
