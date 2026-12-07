import { before, test } from "node:test";
import assert from "node:assert/strict";
import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "../build.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = join(ROOT, "docs");
const SITE = join(ROOT, "site");

function walk(dir, extension) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walk(full, extension));
    } else if (entry.endsWith(extension)) {
      files.push(full);
    }
  }
  return files;
}

function read(file) {
  return readFileSync(file, "utf8");
}

function countWords(markdown) {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_|~-]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
}

function localLinks(text, extensionPattern = /\.md|\.html|\.css/) {
  const links = [];
  const linkPattern = /\[[^\]]*\]\(([^)\s]+)\)/g;
  let match;
  while ((match = linkPattern.exec(text))) {
    links.push(match[1]);
  }
  if (extensionPattern) {
    return links.filter((href) => extensionPattern.test(href));
  }
  return links;
}

function isExternal(href) {
  return /^(https?:|mailto:|tel:|data:)/i.test(href) || href.startsWith("#");
}

function assertLocalFile(baseDir, href, label) {
  if (isExternal(href)) return;
  const clean = href.split("#")[0].split("?")[0];
  if (!clean) return;
  const target = resolve(baseDir, clean);
  assert.ok(existsSync(target), `${label}: missing local link ${href}`);
}

before(() => {
  build();
});

test("idea gate is specific and says BUILD", () => {
  const idea = read(join(ROOT, "idea.md"));
  for (const label of ["Problem:", "Who:", "Today:", "Alternatives:", "Why this wins:"]) {
    assert.match(idea, new RegExp(`^${label} .{40,}`, "m"), `missing specific ${label} line`);
  }
  assert.match(idea, /^VERDICT: BUILD$/m);
});

test("manual has at least 3 substantive documents and 3000+ words", () => {
  const docs = walk(DOCS, ".md");
  const mainDocs = docs.filter((file) => !file.includes(`${join("docs", "printables")}`));
  assert.ok(mainDocs.length >= 3, "expected at least three main documents");

  const wordCounts = mainDocs.map((file) => countWords(read(file)));
  const total = wordCounts.reduce((sum, count) => sum + count, 0);
  assert.ok(total >= 3000, `expected 3000+ words, found ${total}`);
  assert.ok(
    wordCounts.filter((count) => count >= 800).length >= 3,
    "expected at least three documents of 800+ words",
  );

  for (const file of mainDocs) {
    const text = read(file);
    assert.match(text, /^# .+/m, `${relative(ROOT, file)} needs an H1`);
    assert.ok(
      (text.match(/^## /gm) || []).length >= 2,
      `${relative(ROOT, file)} needs at least two H2 sections`,
    );
  }
});

test("all Markdown links in the docs resolve locally", () => {
  for (const file of walk(DOCS, ".md")) {
    const text = read(file);
    for (const href of localLinks(text)) {
      assertLocalFile(dirname(file), href, relative(ROOT, file));
    }
  }
});

test("README links resolve and Usage has copy-paste commands", () => {
  const readme = read(join(ROOT, "README.md"));
  assert.match(readme, /^## Usage$/m);
  for (const command of ["npm test", "npm run build", "npm run serve"]) {
    assert.ok(readme.includes(command), `README Usage is missing ${command}`);
  }
  assert.match(readme, /Asdale Dynamics, LLC/);
  for (const href of localLinks(readme)) {
    assertLocalFile(ROOT, href, "README.md");
  }
});

test("build creates the complete static site", () => {
  const result = build();
  assert.ok(result.pages >= 10, `expected 10+ generated pages, got ${result.pages}`);
  for (const page of [
    "index.html",
    "ai-study-plans.html",
    "practice-quizzes.html",
    "essay-feedback.html",
    "math-refresher.html",
    "verify-answers.html",
    "planners-and-logs.html",
    "low-cost-resources.html",
    "printables/weekly-planner.html",
    "printables/confidence-log.html",
  ]) {
    assert.ok(existsSync(join(SITE, page)), `missing generated page ${page}`);
  }
  assert.ok(existsSync(join(SITE, "style.css")), "missing generated stylesheet");

  const planner = read(join(SITE, "printables/weekly-planner.html"));
  const log = read(join(SITE, "printables/confidence-log.html"));
  assert.match(planner, /print-button/);
  assert.match(log, /Confidence \(1–5\)/);
  assert.match(planner, /Asdale Dynamics, LLC/);
  assert.match(log, /Asdale Dynamics, LLC/);
});

test("all links in the generated site resolve locally", () => {
  const pages = walk(SITE, ".html");
  assert.ok(pages.length >= 10);
  for (const file of pages) {
    const text = read(file);
    const hrefs = [...text.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
    for (const href of hrefs) {
      assertLocalFile(dirname(file), href.replaceAll("&amp;", "&"), relative(ROOT, file));
    }
    assert.doesNotMatch(text, /href="[^"]+\.md(?:#|")/, `${relative(ROOT, file)} has an unconverted .md link`);
  }
});

test("site includes navigation, print styles, and credit", () => {
  const index = read(join(SITE, "index.html"));
  assert.match(index, /class="site-nav"/);
  assert.match(index, /Back to <span>Study<\/span>/);
  assert.match(index, /Asdale Dynamics, LLC/);

  const css = read(join(SITE, "style.css"));
  assert.match(css, /@media print/);
  assert.match(css, /\.print-button/);
});

test("license and README credit are exact", () => {
  const license = read(join(ROOT, "LICENSE"));
  assert.match(license, /^MIT License$/m);
  assert.match(license, /^Copyright \(c\) 2026 Asdale Dynamics, LLC$/m);
  const readme = read(join(ROOT, "README.md"));
  assert.match(readme, /MIT License\. Copyright \(c\) 2026 Asdale Dynamics, LLC\./);
});

test("no workflow files are present", () => {
  assert.ok(!existsSync(join(ROOT, ".github", "workflows")), "workflow files are not allowed");
});

test("content has no unfinished markers", () => {
  const files = [
    ...walk(DOCS, ".md"),
    ...walk(SITE, ".html"),
    join(ROOT, "README.md"),
    join(ROOT, "STATUS.md"),
    join(ROOT, "idea.md"),
  ];
  const unfinishedWords = ["TO" + "DO", "T" + "BD", "PLACE" + "HOLDER", "ST" + "UB"];
  const pattern = new RegExp(`\\b(${unfinishedWords.join("|")})\\b|lorem` + " ipsum", "i");
  for (const file of files) {
    assert.doesNotMatch(read(file), pattern, `${relative(ROOT, file)} contains an unfinished marker`);
  }
});

test("status report covers build, run, verification, and gaps", () => {
  const status = read(join(ROOT, "STATUS.md"));
  for (const heading of ["What was built", "How to run", "Verification", "Known gaps"]) {
    assert.match(status, new RegExp(`^## ${heading}`, "m"), `STATUS.md missing ${heading}`);
  }
  assert.match(status, /npm test/);
  assert.match(status, /site\/index\.html/);
});
