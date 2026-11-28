import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = path => readFileSync(join(root, path), "utf8");

test("publisher filtering uses existing sheet metadata rather than a hard-coded publisher list", () => {
  const html = read("index.html");
  const script = read("script.js");
  assert.ok(html.includes('id="publisherFilter"'));
  assert.ok(html.includes('onchange="setPublisherFilter(this.value)"'));
  assert.ok(script.includes('item?.["Publisher/Company"] || item?.["Publisher"]'));
  assert.ok(script.includes("function populatePublisherFilter()"));
  assert.ok(script.includes("function setPublisherFilter(value)"));
  assert.ok(script.includes("publisherMatch"));
  assert.ok(script.includes("yearMatch && publisherMatch && personalMatch"));
  assert.doesNotMatch(script, /Oswaal|Educart|Arihant|NODIA|Goyal Brothers/i);
});

test("publisher and year refinements remain independent and the source catalogue stays read-only", () => {
  const html = read("index.html");
  const script = read("script.js");
  assert.ok(html.includes('id="yearFilter"'));
  assert.ok(html.includes('id="publisherFilter"'));
  assert.ok(script.includes('const selectedYear = document.getElementById("yearFilter")'));
  assert.ok(script.includes("const selectedPublisher = normalizePublisherValue"));
  assert.ok(script.includes('const publisherMatch = selectedPublisher === "all"'));
  assert.ok(script.includes("const primaryCsvUrl ="));
  assert.doesNotMatch(script, /spreadsheets\.googleapis\.com[\s\S]{0,300}(?:POST|PUT|PATCH|DELETE)/i);
});

test("the shared design layer is loaded on every public page with a rendered interface", () => {
  const pages = ["index.html","login.html","dashboard.html","admin-1.html","faq.html","privacy-policy.html","cookie-policy.html","terms-and-conditions.html","refund-policy.html","404.html","blog/index.html","blog/how-to-use-icse-masterclass-study-vault.html","blog/icse-class-10-date-sheet-2027.html","blog/icse-class-10-study-plan.html"];
  for (const page of pages) assert.match(read(page), /site-polish\.css(?:\?v=\d+)?/, page);
  assert.ok(read("index.html").includes("site-polish.css?v=2"));
});

test("shared visual tokens preserve Paper Light and avoid costly visual effects", () => {
  const css = read("site-polish.css");
  assert.ok(css.includes("--site-paper:#FAF9F6"));
  assert.ok(css.includes("--site-surface:#FFFFFF"));
  assert.ok(css.includes("--site-ink:#1E293B"));
  assert.ok(css.includes("--site-primary:#1D4ED8"));
  assert.ok(css.includes("min-height:48px"));
  assert.equal((css.match(/\\{/g) || []).length, (css.match(/\\}/g) || []).length);
  assert.doesNotMatch(css, /mix-blend-mode\s*:\s*difference|backdrop-filter\s*:\s*blur|linear-gradient|radial-gradient/i);
});

test("404 page uses local system fonts and no remote Tailwind or Google Fonts", () => {
  const html = read("404.html");
  assert.ok(html.includes('class="mc-not-found"'));
  assert.doesNotMatch(html, /cdn\.tailwindcss\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/);
});

test("service worker precaches the shared visual layer under a fresh cache version", () => {
  const sw = read("sw.js");
  assert.ok(sw.includes("icse-masterclass-v1.21.0-ux-polish"));
  assert.ok(sw.includes("./site-polish.css?v=2"));
  assert.ok(sw.includes("./swiss-editorial.css?v=1"));
});

test("protected copyright and non-affiliation copy remains present", () => {
  const html = read("index.html");
  assert.ok(html.includes("About ICSE MasterClass Study Vault"));
  assert.ok(html.includes("Resource Index, Copyright and Disclaimer"));
  assert.ok(html.includes("not affiliated with, authorised by or endorsed by the Council for the Indian School Certificate Examinations (CISCE)"));
  assert.ok(html.includes("Original authors, publishers and rights holders retain their respective rights"));
  assert.ok(html.includes("icsemasterclass@gmail.com"));
});

test("blog pages provide keyboard skip navigation to the main landmark", () => {
  const pages = [
    "blog/index.html",
    "blog/how-to-use-icse-masterclass-study-vault.html",
    "blog/icse-class-10-date-sheet-2027.html",
    "blog/icse-class-10-study-plan.html"
  ];
  for (const page of pages) {
    const html = read(page);
    assert.ok(html.includes('class="editorial-skip-link" href="#main-content" tabindex="0"'), page);
    assert.match(html, /<main id="main-content" tabindex="-1"/i, page);
  }
  const css = read("blog/blog.css");
  assert.match(css, /editorial-skip-link:focus/);
  assert.match(css, /editorial-skip-link\{position:fixed;/);
  assert.match(css, /transform:translateY\(0\)/);
});

test("homepage exposes answer-ready directory guidance and matching site schema", () => {
  const html = read("index.html");
  assert.ok(html.includes('id="study-vault-guide"'));
  assert.ok(html.includes("An independent ICSE Class 10 resource directory"));
  assert.ok(html.includes("previous-year questions, specimen papers and revision resources"));
  assert.ok(html.includes('"@type":"WebSite"'));
  assert.ok(html.includes('"@type":"WebPage"'));
  assert.ok(html.includes('property="og:image:alt"'));
  assert.ok(html.includes("not an official CISCE website or service"));
});

test("service worker invalidates the previous shell cache after editorial accessibility changes", () => {
  const sw = read("sw.js");
  assert.ok(sw.includes("icse-masterclass-v1.21.0-ux-polish"));
  assert.ok(sw.includes('"./blog/blog.css"'));
});


test("homepage FAQ schema mirrors visible questions and answers", () => {
  const html = read("index.html");
  assert.ok(html.includes('id="study-vault-faq"'));
  assert.ok(html.includes("Is ICSE MasterClass an official CISCE website?"));
  assert.ok(html.includes("Are the resources in the Study Vault free?"));
  assert.ok(html.includes("Are the PDFs and notes produced by Team MasterClass?"));
  assert.ok(html.includes('"@type":"FAQPage"'));
  assert.ok(html.includes("Read all Study Vault FAQs"));
});


test("mobile search placeholder stays concise and the logo has descriptive alt text", () => {
  const html = read("index.html");
  assert.ok(html.includes('placeholder="Search title, subject or chapter"'));
  assert.ok(html.includes('alt="ICSE MasterClass Study Vault logo for the independent ICSE Class 10 study-resource directory"'));
  assert.ok(html.includes("Guide last updated: 15 November 2026"));
});


test("sitemap homepage lastmod reflects homepage edits without changing blog and FAQ dates", () => {
  const sitemap = read("sitemap.xml");
  assert.ok(sitemap.includes("<loc>https://icse-cbse-10-12.github.io/icse-class-10-materials/</loc><lastmod>2026-11-28</lastmod>"));
  assert.ok(sitemap.includes("<loc>https://icse-cbse-10-12.github.io/icse-class-10-materials/blog/</loc><lastmod>2026-11-12</lastmod>"));
  assert.ok(sitemap.includes("<loc>https://icse-cbse-10-12.github.io/icse-class-10-materials/faq.html</loc><lastmod>2026-11-12</lastmod>"));
});


test("deferred Tailwind configuration waits until the CDN is available", () => {
  const html = read("index.html");
  assert.ok(html.includes('document.addEventListener("DOMContentLoaded"'));
  assert.ok(html.includes("if (!window.tailwind) return;"));
  assert.ok(html.includes("window.tailwind.config = {"));
  assert.ok(html.includes('src="https://cdn.tailwindcss.com" defer'));
  assert.doesNotMatch(html, /(^|[^\w.])tailwind\.config\s*=/m);
});

test("student dashboard safely handles a missing optional due-date input", () => {
  const script = read("student-dashboard.js");
  assert.match(script, /const dashboardTaskDue = \$\("dashboardTaskDue"\); if \(dashboardTaskDue\) dashboardTaskDue\.min = today\(\);/);
});


test("dashboard Tailwind configuration waits for the deferred CDN", () => {
  const html = read("dashboard.html");
  assert.ok(html.includes('document.addEventListener("DOMContentLoaded"'));
  assert.ok(html.includes("if (!window.tailwind) return;"));
  assert.ok(html.includes("window.tailwind.config = {"));
  assert.ok(html.includes('src="https://cdn.tailwindcss.com" defer'));
  assert.doesNotMatch(html, /(^|[^\w.])tailwind\.config\s*=/m);
});

test("student dashboard progress renderer tolerates pages without dashboard widgets", () => {
  const script = read("student-dashboard.js");
  assert.ok(script.includes('const tasksDone = $("dashboardTasksDone");'));
  assert.ok(script.includes('if (!tasksDone || !tasksTotal || !completion || !sessionsEl || !minutesEl || !root) return;'));
  assert.ok(script.includes('const dashboardTaskDue = $("dashboardTaskDue"); if (dashboardTaskDue) dashboardTaskDue.min = today();'));
});


test("custom 404 resolves project-site assets from the repository root and uses authored styles", () => {
  const html = read("404.html");
  assert.ok(html.includes('<base href="/icse-class-10-materials/">'));
  assert.ok(html.includes('href="site-polish.css?v=1"'));
  assert.ok(html.includes('href="./"'));
  assert.ok(html.includes('src="consent-manager.js"'));
  assert.ok(html.includes('aria-labelledby="not-found-title"'));
  assert.doesNotMatch(html, /\b(?:w-full|max-w-2xl|text-center|mb-\d+|text-amber-\d+|rounded-xl|inline-flex|focus:ring-\d+|ml-\d+)\b/);
});

test("dark-mode subject cards keep readable text and distinct illustration colours", () => {
  const css = read("site-polish.css");
  assert.ok(css.includes('body.mc-home[data-site-mode="dark"] #mainSubjectGrid .mc-subject-item'));
  assert.ok(css.includes('body.mc-home[data-site-mode="midnight"] #mainSubjectGrid .mc-subject-item'));
  assert.ok(css.includes('background:var(--mc-paper-2) !important;'));
  assert.ok(css.includes('color:var(--mc-ink) !important;'));
  assert.ok(css.includes('color:var(--mc-ink-mute) !important;'));
  const luminance = hex => {
    const rgb = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255);
    const linear = rgb.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const contrast = (foreground, background) => {
    const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
    return (values[0] + 0.05) / (values[1] + 0.05);
  };
  assert.ok(contrast("#F0EBDD", "#30362D") >= 4.5, "dark card title must meet WCAG AA");
  assert.ok(contrast("#B6B4A8", "#30362D") >= 4.5, "dark card helper text must meet WCAG AA");
  for (const [foreground, background] of [
    ["#8CC7E8", "#263B49"], ["#E7A99B", "#47312E"], ["#A7D5AE", "#2E4435"],
    ["#C7B2E6", "#3C3448"], ["#A5D7D4", "#2B4140"], ["#E2C58F", "#493D29"],
    ["#B7D0B8", "#354238"]
  ]) assert.ok(contrast(foreground, background) >= 4.5, `${foreground} on ${background} must meet WCAG AA`);
});


test("embedded catalogue wrapper preserves theme-owned text colours", () => {
  const source = read("routes.js");
  assert.match(source, /body\[data-site-mode="light"\]\{background:#ede9df!important;color:#282a27!important\}/);
  assert.doesNotMatch(source, /#mainContent\{[^}]*color:/);
});


test("runtime and build-time deduplication preserve distinct source URLs", () => {
  const runtime = read("script.js");
  const builder = read("scripts/build-catalog.mjs");
  assert.ok(runtime.includes("Compare the complete published row, including every source URL."));
  assert.ok(runtime.includes("const identity = fields.map(key => [key, String(item[key] ?? \"\").trim()]);"));
  assert.ok(builder.includes("const identity = CATALOG_FIELDS.map(field => [field, clean(item[field])])"));
});
