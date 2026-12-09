// Lists Chinese UI strings that have no English entry in i18n/en.json yet.
// Sources: the portfolio pages (the handbook is Chinese-only), t("...") calls in
// portfolio-app.js, and error messages the Worker API returns.
// Usage: node scripts/i18n-extract.mjs [--prune]  -> writes i18n/missing.json;
//        --prune also drops entries from i18n/en.json that nothing uses any more.
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const ejs = require("ejs");
const { getPageContent } = require("../lib/site-content.js");
const { PAGE_ROUTES } = require("../lib/site-routes.js");
const { CJK, isBilingualRoute, loadDictionary, collectHtmlStrings } = require("../lib/i18n.js");

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VIEWS_DIR = path.join(ROOT_DIR, "views");

function withoutMarkdown(value) {
  if (Array.isArray(value)) return value.map(withoutMarkdown);
  if (!value || typeof value !== "object") return value;
  const next = Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, withoutMarkdown(entry)]));
  if (next.markdownHtml) next.markdownHtml = "<!-- article body -->";
  return next;
}

async function collectFromPages(into) {
  for (const route of PAGE_ROUTES.filter(isBilingualRoute)) {
    const content = getPageContent(ROOT_DIR, route.key);
    const page = withoutMarkdown(content.page);
    const templatePath = path.join(VIEWS_DIR, `${page.template}.ejs`);
    const html = await ejs.renderFile(
      templatePath,
      {
        site: content.site,
        page,
        sidebar: page.sidebar ? content.sidebars[page.sidebar] : null,
        currentPath: route.path,
      },
      { root: VIEWS_DIR, views: [VIEWS_DIR], filename: templatePath }
    );
    collectHtmlStrings(html, into);
  }
}

async function collectFromFile(file, pattern, into) {
  const source = await fs.readFile(path.join(ROOT_DIR, file), "utf8");
  for (const match of source.matchAll(pattern)) {
    const text = JSON.parse(`"${match[1]}"`);
    if (CJK.test(text)) into.add(text);
  }
}

async function listFiles(dir) {
  const entries = await fs.readdir(path.join(ROOT_DIR, dir), { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) =>
      entry.isDirectory() ? listFiles(path.join(dir, entry.name)) : [path.join(dir, entry.name)]
    )
  );
  return files.flat().filter((file) => file.endsWith(".mjs"));
}

const strings = new Set();
await collectFromPages(strings);
await collectFromFile("portfolio-app.js", /\bt\("((?:[^"\\]|\\.)*)"/g, strings);
for (const file of await listFiles("src/worker")) {
  await collectFromFile(file, /(?:error:\s*|new Error\()"((?:[^"\\]|\\.)*)"/g, strings);
}

const dictionary = loadDictionary(ROOT_DIR);
const missing = [...strings].filter((text) => dictionary[text] === undefined);

if (process.argv.includes("--prune")) {
  const kept = Object.fromEntries(Object.entries(dictionary).filter(([text]) => strings.has(text)));
  const dropped = Object.keys(dictionary).length - Object.keys(kept).length;
  await fs.writeFile(path.join(ROOT_DIR, "i18n", "en.json"), `${JSON.stringify(kept, null, 2)}\n`, "utf8");
  console.log(`pruned ${dropped} unused entries from i18n/en.json`);
}
await fs.mkdir(path.join(ROOT_DIR, "i18n"), { recursive: true });
await fs.writeFile(path.join(ROOT_DIR, "i18n", "missing.json"), `${JSON.stringify(missing, null, 2)}\n`, "utf8");
console.log(`${strings.size} UI strings, ${missing.length} missing an English translation -> i18n/missing.json`);
