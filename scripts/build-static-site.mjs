import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const ejs = require("ejs");
const { getPageContent } = require("../lib/site-content.js");
const { PAGE_ROUTES } = require("../lib/site-routes.js");
const { LANGS, isBilingualRoute, loadDictionary, translateHtml } = require("../lib/i18n.js");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");
const VIEWS_DIR = path.join(ROOT_DIR, "views");

const STATIC_FILES = [
  "styles.css",
  "app.js",
  "portfolio-app.js",
  "portfolio-bridge.css",
  "portfolio-legacy.css",
  "theme.css",
  "lang.js",
  "assets/portfolio-preview.png",
];

async function ensureCleanDir(targetDir) {
  await fs.rm(targetDir, { recursive: true, force: true });
  await fs.mkdir(targetDir, { recursive: true });
}

async function copyStaticAssets() {
  await Promise.all(
    STATIC_FILES.map(async (relativePath) => {
      const from = path.join(ROOT_DIR, relativePath);
      const to = path.join(DIST_DIR, relativePath);
      await fs.mkdir(path.dirname(to), { recursive: true });
      await fs.copyFile(from, to);
    })
  );
}

// Each language gets its own tree (dist/en, dist/zh); the Worker picks one per
// request from the "lang" cookie.
function resolveOutputPath(routePath, lang) {
  return path.join(DIST_DIR, lang, routePath.slice(1), "index.html");
}

function localize(html, lang, dictionary) {
  const localized = lang === "zh" ? html : translateHtml(html, dictionary);
  const runtimeStrings = lang === "zh" ? "{}" : JSON.stringify(dictionary).replace(/</g, "\\u003c");
  return localized
    .replace(/<html lang="[^"]*"/, `<html lang="${lang === "zh" ? "zh-CN" : "en"}" data-lang="${lang}"`)
    .replace("<head>", `<head>\n    <script>window.__I18N__ = ${runtimeStrings};</script>`);
}

async function renderRoute(route, dictionary) {
  const content = getPageContent(ROOT_DIR, route.key);

  if (!content) {
    throw new Error(`Missing content for route ${route.path} (${route.key})`);
  }

  const templatePath = path.join(VIEWS_DIR, `${content.page.template}.ejs`);
  const html = await ejs.renderFile(
    templatePath,
    {
      site: content.site,
      page: content.page,
      sidebar: content.page.sidebar ? content.sidebars[content.page.sidebar] : null,
      currentPath: route.path,
    },
    {
      root: VIEWS_DIR,
      views: [VIEWS_DIR],
      filename: templatePath,
    }
  );

  for (const lang of LANGS) {
    const outputPath = resolveOutputPath(route.path, lang);
    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    const outputLang = isBilingualRoute(route) ? lang : "zh";
    await fs.writeFile(outputPath, localize(html, outputLang, dictionary), "utf8");
  }
}

async function writeManifest() {
  const manifest = {
    generatedAt: new Date().toISOString(),
    routes: PAGE_ROUTES.map((route) => route.path),
    langs: LANGS,
    assets: STATIC_FILES,
  };

  await fs.writeFile(
    path.join(DIST_DIR, "build-manifest.json"),
    JSON.stringify(manifest, null, 2),
    "utf8"
  );
}

async function build() {
  await ensureCleanDir(DIST_DIR);
  await copyStaticAssets();

  const dictionary = loadDictionary(ROOT_DIR);
  for (const route of PAGE_ROUTES) {
    await renderRoute(route, dictionary);
  }

  await writeManifest();
  console.log(`Static site build completed at ${DIST_DIR}`);
}

build().catch((error) => {
  console.error("Static site build failed");
  console.error(error);
  process.exitCode = 1;
});
