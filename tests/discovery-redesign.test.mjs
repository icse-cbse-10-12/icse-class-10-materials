import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = path => readFileSync(join(root, path), "utf8");

test("homepage presents the redesigned visual discovery experience", () => {
  const html = read("home/index.html");
  assert.match(html, /discovery-redesign\.css/);
  assert.match(html, /class="hero-visual"/);
  assert.match(html, /class="resource-paths"/);
  assert.match(html, /Notes &amp; revision/);
  assert.match(html, /Question banks/);
  assert.match(html, /Previous-year papers/);
  for (const subject of ["Mathematics", "Physics", "Chemistry", "Biology", "History & Civics", "Geography", "English", "Computer Applications"]) {
    assert.ok(html.includes(subject), `Missing subject entry: ${subject}`);
  }
});

test("materials page keeps the existing searchable catalogue integration", () => {
  const html = read("Materials/index.html");
  assert.match(html, /discovery-redesign\.css/);
  assert.match(html, /class="materials-shortcuts"/);
  assert.match(html, /href="\?q=Notes"/);
  assert.match(html, /href="\?q=Question%20Banks"/);
  assert.match(html, /href="\?q=PYQs"/);
  assert.match(html, /href="\?q=Specimen%20Papers"/);
  assert.match(html, /src="\.\.\/index\.html\?embed=1#globalSearchWrap"/);
  assert.match(html, /data-existing-app/);
  assert.match(html, /id="frameStatus"/);
  assert.match(html, /Open full Study Vault/);
});

test("redesign retains independent-resource and publisher disclosures", () => {
  const html = read("home/index.html");
  assert.match(html, /not affiliated with or endorsed by CISCE/i);
  assert.match(html, /Published by Team MasterClass/);
  assert.match(html, /mailto:icsemasterclass@gmail\.com/);
});

test("discovery styles include responsive, focus and reduced-motion support", () => {
  const css = read("discovery-redesign.css");
  assert.match(css, /@media\s*\(max-width:\s*700px\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /\.materials-shortcuts/);
  assert.match(css, /\.hero-visual/);
});


test("unselected shared material and document viewer stay out of the initial page", () => {
  const html = read("index.html");
  const js = read("script.js");
  assert.match(html, /id="sharedMaterialPage"\s+hidden/);
  assert.match(html, /id="detailView"[\s\S]*?hidden/);
  assert.match(html, /id="eduBotUnavailableNotice"[^>]*hidden/);
  assert.match(js, /page\.hidden = false/);
  assert.match(js, /sharedPage\.hidden = true/);
});

test("offline state remains event-driven and iOS install guidance lives in Settings", () => {
  const html = read("index.html");
  const pwa = read("pwa.js");
  assert.match(html, /id="offlineNotice"[^>]*hidden/);
  assert.match(pwa, /navigator\.onLine !== false/);
  assert.match(pwa, /addEventListener\("offline"/);
  assert.match(pwa, /addEventListener\("online"/);
  assert.match(html, /id="pwaInstallHelpSection"[\s\S]*?id="pwaIosInstallGuide"/);
  assert.match(html, /id="pwaIosInstallSettingsLink"[^>]*toggleSettings\(true\)/);
  assert.match(pwa, /iosSettingsLink\.hidden = false/);
});

test("mobile catalogue controls are compact, touch-sized and subject metadata expands accessibly", () => {
  const html = read("index.html");
  const js = read("script.js");
  const css = read("mobile-library-ux.css");
  assert.match(html, /mobile-library-ux\.css/);
  assert.match(js, /mc-material-subject-popover/);
  assert.match(js, /mc-material-subject-popover-content/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /#globalSearchWrap[\s\S]*?position:\s*sticky/);
  assert.match(css, /\.study-desk-detail-search[\s\S]*?position:\s*sticky/);
});

test("legal and FAQ copy remains available in native collapsed disclosures", () => {
  const html = read("index.html");
  assert.match(html, /<details class="library-legal">/);
  assert.doesNotMatch(html, /<details class="library-legal" open>/);
  assert.match(html, /About ICSE MasterClass Study Vault/);
  assert.match(html, /Resource Index, Copyright and Disclaimer/);
  assert.match(html, /not affiliated with, authorised by or endorsed by CISCE/i);
  assert.match(html, /mailto:icsemasterclass@gmail\.com/);
  assert.match(html, /<section id="study-vault-faq"/);
  assert.match(html, /<details><summary>Is ICSE MasterClass an official CISCE website\?/);
});


test("global and subject search remain one-at-a-time navigation states", () => {
  const js = read("script.js");
  assert.match(js, /globalWrap\?\.classList\.add\("hidden"\)/);
  assert.match(js, /detailView\?\.classList\.remove\("hidden"\)/);
  assert.match(js, /getElementById\("globalSearchWrap"\)\?\.classList\.remove\("hidden"\)/);
  assert.match(js, /detailView\?\.classList\.add\("hidden"\)/);
});
