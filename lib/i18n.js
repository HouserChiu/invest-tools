// Build-time translation. The site is authored in Chinese; i18n/en.json maps
// each Chinese UI string to English. Pages are rendered once and the English
// copy is produced by swapping whole text nodes and a few attributes, so the
// templates stay plain. Markdown article bodies are not in the dictionary and
// stay in Chinese.
const fs = require("fs");
const path = require("path");

const LANGS = ["en", "zh"];
// Only the portfolio tool has an English UI; the handbook is written for
// Chinese readers and is served in Chinese whatever the language setting.
const isBilingualRoute = (route) => route.key.startsWith("portfolio");
const DEFAULT_LANG = "en";
const CJK = /[一-鿿]/;
const TRANSLATED_ATTRIBUTES = ["placeholder", "title", "aria-label", "alt", "content"];

function loadDictionary(rootDir) {
  const file = path.join(rootDir, "i18n", "en.json");
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
}

function translateText(raw, dictionary) {
  const trimmed = raw.trim();
  if (!trimmed || !CJK.test(trimmed)) return raw;
  const translated = dictionary[trimmed];
  if (translated === undefined) return raw;
  // Rendered HTML is already escaped; only the replacement needs escaping.
  return raw.replace(trimmed, () => escapeHtml(translated));
}

function escapeHtml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function mapHtmlStrings(html, visit) {
  // Leave script and style bodies alone.
  return html
    .split(/(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>)/i)
    .map((chunk, index) => {
      if (index % 2 === 1) return chunk;
      return chunk
        .replace(/>([^<>]+)</g, (match, text) => `>${visit(text)}<`)
        .replace(
          new RegExp(`\\s(${TRANSLATED_ATTRIBUTES.join("|")})="([^"]*)"`, "g"),
          (match, name, value) => ` ${name}="${visit(value)}"`
        );
    })
    .join("");
}

function translateHtml(html, dictionary) {
  return mapHtmlStrings(html, (text) => translateText(text, dictionary));
}

function collectHtmlStrings(html, into) {
  mapHtmlStrings(html, (text) => {
    const trimmed = text.trim();
    if (trimmed && CJK.test(trimmed)) into.add(trimmed);
    return text;
  });
}

module.exports = {
  LANGS,
  DEFAULT_LANG,
  isBilingualRoute,
  CJK,
  loadDictionary,
  translateHtml,
  collectHtmlStrings,
};
